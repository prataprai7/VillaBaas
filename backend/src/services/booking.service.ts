import { BookingMongoRepository } from "../repositories/booking.repository";
import { IBooking } from "../models/booking.model";
import { HttpException } from "../exceptions/http-exception";
import { sendBookingConfirmationEmail, sendBookingCancellationEmail } from "../services/email.service";
import { UserMongoRepository } from "../repositories/user.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { BookedNightMongoRepository } from "../repositories/booked-night.repository";
import { CreateBookingDTO } from "../dtos/booking.dto";
import { IVilla } from "../models/villa.model";
import { nightsBetween, toNepalDay } from "../utils/date.util";
import { priceStay, UnknownPriceReason } from "../utils/pricing.util";
import mongoose from "mongoose";

const PAY_AT_PROPERTY = "cash";
const MAX_NIGHTS = 90;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
// How long unpaid dates are kept for a guest who is about to pay.
const PAYMENT_HOLD_MS = 30 * MINUTE_MS;

const DATES_TAKEN = "These dates are already booked. Please choose other dates";

const UNKNOWN_PRICE: Record<UnknownPriceReason, string> = {
    onRequest: "This villa gives its price on request, so it can't be booked online yet",
    guests:    "We don't have this villa's price for a group this size yet. Please choose fewer guests",
    days:      "We don't have this villa's price for all of these nights yet. Please choose other days",
};

const bookingRepository = new BookingMongoRepository();
const villaRepository   = new VillaMongoRepository();
const nightRepository   = new BookedNightMongoRepository();
const userRepository    = new UserMongoRepository();

export class BookingService {
    // A booking is treated as "completed" once its checkout date has passed,
    // as long as it was actually paid for. This is computed on read — we
    // never write "completed" back to MongoDB, so there's no cron job or
    // background task needed; it's always accurate the moment it's asked for.
    private withComputedStatus(booking: IBooking): IBooking {
        const isPastCheckout = new Date(booking.checkOut).getTime() < Date.now();
        if (booking.status === "paid" && isPastCheckout) {
            // booking may be a Mongoose document; spread its plain data if available
            const plain = typeof (booking as any).toObject === "function"
                ? (booking as any).toObject()
                : booking;
            return { ...plain, status: "completed" } as IBooking;
        }
        return booking;
    }

    private async findVillaToBook(data: CreateBookingDTO): Promise<IVilla> {
        if (data.villaId) {
            const villa = await villaRepository.getVillaById(data.villaId);
            if (villa && villa.isActive !== false) return villa;
        } else if (data.villaName && data.location) {
            const matches = await villaRepository.findActiveByNameAndLocation(data.villaName, data.location);
            if (matches.length === 1) return matches[0];
        }
        throw new HttpException(404, "This villa is not available to book");
    }

    // Reserves the booking's nights, or throws if any of them is taken.
    // No expiresAt means they stay reserved until the booking is cancelled.
    private async holdNights(booking: IBooking, expiresAt: Date | null): Promise<void> {
        // Bookings from before villaId was stored have no reserved nights, so
        // compare dates with them directly. The extra day on each side covers
        // times that were saved in another time zone.
        const older = await bookingRepository.findPaidWithoutVillaId(
            booking.villaName,
            booking.location,
            new Date(booking.checkIn.getTime() - DAY_MS),
            new Date(booking.checkOut.getTime() + DAY_MS)
        );
        const overlapsOlder = older.some(
            (b) => toNepalDay(b.checkIn) < booking.checkOut && toNepalDay(b.checkOut) > booking.checkIn
        );
        if (overlapsOlder) throw new HttpException(409, DATES_TAKEN);

        const claimed = await nightRepository.claim(
            {
                villaId:   booking.villaId!,
                bookingId: booking._id,
                userId:    booking.userId,
                checkIn:   booking.checkIn,
                checkOut:  booking.checkOut,
            },
            expiresAt
        );
        if (!claimed) throw new HttpException(409, DATES_TAKEN);
    }

    async createBooking(userId: string, data: CreateBookingDTO): Promise<IBooking> {
        const checkIn  = toNepalDay(data.checkIn);
        const checkOut = toNepalDay(data.checkOut);
        const nights   = nightsBetween(checkIn, checkOut);
        if (nights <= 0) throw new HttpException(400, "Check-out must be after check-in");
        if (nights > MAX_NIGHTS) throw new HttpException(400, `A stay can be at most ${MAX_NIGHTS} nights`);
        if (checkIn < toNepalDay(new Date())) throw new HttpException(400, "Check-in date has already passed");

        const villa = await this.findVillaToBook(data);
        if (data.guests > villa.guests)
            throw new HttpException(400, `This villa takes at most ${villa.guests} guests`);

        const stay = priceStay(villa, checkIn, checkOut, data.guests);
        if (!stay.known) throw new HttpException(400, UNKNOWN_PRICE[stay.reason]);

        const payAtProperty = data.paymentMethod === PAY_AT_PROPERTY;
        const booking = {
            _id:           new mongoose.Types.ObjectId(),
            userId:        new mongoose.Types.ObjectId(userId),
            villaId:       villa._id,
            villaName:     villa.name,
            villaType:     villa.type,
            location:      villa.location,
            image:         villa.img,
            checkIn,
            checkOut,
            guests:        data.guests,
            nights,
            // The average, because nights can have different prices.
            pricePerNight: Math.round(stay.total / nights),
            totalPrice:    stay.total,
            status:        "unpaid",
            ...(payAtProperty && { paymentMethod: PAY_AT_PROPERTY }),
        } as IBooking;

        await this.holdNights(booking, payAtProperty ? null : new Date(Date.now() + PAYMENT_HOLD_MS));
        try {
            return await bookingRepository.create(booking);
        } catch (error) {
            await nightRepository.release(booking._id);
            throw error;
        }
    }

    async getUserBookings(userId: string): Promise<IBooking[]> {
        const bookings = await bookingRepository.findByUser(userId);
        return bookings.map((b) => this.withComputedStatus(b));
    }

    // NEW: single-booking lookup with ownership check. Used by the Khalti
    // initiate/verify flow, and by the frontend success page.
    async getBookingById(bookingId: string, userId: string): Promise<IBooking> {
        const booking = await bookingRepository.findById(bookingId);
        if (!booking) throw new HttpException(404, "Booking not found");
        if (booking.userId.toString() !== userId)
            throw new HttpException(403, "Forbidden — not your booking");
        return this.withComputedStatus(booking);
    }

    // Called before a Khalti payment starts. Makes sure the dates are still
    // free and keeps them for the guest while they pay.
    async prepareKhaltiPayment(bookingId: string, userId: string): Promise<IBooking> {
        const booking = await this.getBookingById(bookingId, userId);
        if (booking.status !== "unpaid")
            throw new HttpException(400, "This booking is not payable");
        // Its price was never checked against the villa, so it can't be paid.
        if (!booking.villaId)
            throw new HttpException(400, "This booking is out of date. Please book the villa again");
        if (booking.checkIn < toNepalDay(new Date()))
            throw new HttpException(400, "Check-in date has already passed");

        await this.extendPaymentHold(booking, PAYMENT_HOLD_MS);
        return booking;
    }

    // Remembers which Khalti payment belongs to this booking, and keeps the
    // dates until a little after that payment's link stops working.
    async recordKhaltiPayment(booking: IBooking, pidx: string, linkLifetimeSeconds: number): Promise<void> {
        await bookingRepository.addKhaltiPayment(booking._id.toString(), pidx);
        const linkHoldMs = (Number(linkLifetimeSeconds) || 0) * 1000 + 5 * MINUTE_MS;
        await this.extendPaymentHold(booking, Math.max(PAYMENT_HOLD_MS, linkHoldMs));
    }

    private async extendPaymentHold(booking: IBooking, holdMs: number): Promise<void> {
        const keepUntilCancelled = booking.paymentMethod === PAY_AT_PROPERTY;
        await this.holdNights(booking, keepUntilCancelled ? null : new Date(Date.now() + holdMs));
    }

    // A pidx may only pay for the booking it was created for. Without this, one
    // payment could be used for several bookings with the same total.
    async assertKhaltiPaymentBelongsTo(bookingId: string, userId: string, pidx: string): Promise<void> {
        const booking = await this.getBookingById(bookingId, userId);
        if (!booking.khaltiPidxs?.includes(pidx))
            throw new HttpException(400, "This payment does not belong to this booking");
    }

    // Called once Khalti has confirmed the payment. Checks the amount Khalti
    // received against the booking's real totalPrice before marking it paid.
    async confirmKhaltiPayment(
        bookingId: string,
        userId: string,
        pidx: string,
        verifiedAmountNPR: number
    ): Promise<IBooking> {
        await this.assertKhaltiPaymentBelongsTo(bookingId, userId, pidx);
        const booking = await this.getBookingById(bookingId, userId);

        // The guest reloaded the return page after a successful payment.
        if (booking.khaltiPaidPidx === pidx) return booking;

        // Guard against floating point cents mismatches with a tiny epsilon
        if (Math.abs(booking.totalPrice - verifiedAmountNPR) > 0.5) {
            throw new HttpException(
                400,
                `Paid amount (NPR ${verifiedAmountNPR}) does not match booking total (NPR ${booking.totalPrice})`
            );
        }

        if (booking.status === "cancelled")
            return this.failWithRefundDue(bookingId, pidx, "This booking was cancelled");
        if (booking.status !== "unpaid")
            return this.failWithRefundDue(bookingId, pidx, "Booking has already been paid");

        // The hold may have run out if the guest came back late.
        try {
            await this.holdNights(booking, null);
        } catch (error) {
            if (error instanceof HttpException && error.status === 409)
                return this.failWithRefundDue(bookingId, pidx, "Someone else has booked these dates");
            throw error;
        }

        const updated = await bookingRepository.markPaid(bookingId, pidx);
        if (!updated) {
            // Something else changed the booking just now: a second copy of this
            // request, another payment, or a cancellation.
            const current = await this.getBookingById(bookingId, userId);
            if (current.khaltiPaidPidx === pidx) return current;
            if (current.status === "cancelled") {
                await nightRepository.release(booking._id);
                return this.failWithRefundDue(bookingId, pidx, "This booking was cancelled");
            }
            return this.failWithRefundDue(bookingId, pidx, "Booking has already been paid");
        }

        // Send confirmation email — non-blocking, won't fail the payment
        try {
            const user = await userRepository.getUserById(userId);
            if (user?.email) {
                const fullName = `${user.firstName} ${user.lastName}`;
                await sendBookingConfirmationEmail(user.email, fullName, updated);
            }
        } catch (emailError) {
            console.error("Failed to send confirmation email:", emailError);
        }

        return updated;
    }

    // Khalti has the guest's money but the booking can't use it. Keep a record
    // so the team can send it back.
    private async failWithRefundDue(bookingId: string, pidx: string, reason: string): Promise<never> {
        await bookingRepository.addRefundDue(bookingId, pidx);
        console.error(`Refund due: booking ${bookingId}, Khalti payment ${pidx} (${reason})`);
        throw new HttpException(409, `${reason}. We received your payment, so please contact us for a refund`);
    }

    async cancelBooking(bookingId: string, userId: string): Promise<IBooking> {
        const booking = await bookingRepository.findById(bookingId);
        if (!booking) throw new HttpException(404, "Booking not found");
        if (booking.userId.toString() !== userId)
            throw new HttpException(403, "Forbidden — not your booking");

        const updated = await bookingRepository.markCancelled(bookingId);
        if (!updated) {
            const current = await bookingRepository.findById(bookingId);
            throw new HttpException(
                400,
                current?.status === "cancelled" ? "Booking is already cancelled" : "Cannot cancel a paid booking"
            );
        }
        await nightRepository.release(updated._id);

        // Send cancellation email — non-blocking
        try {
            const user = await userRepository.getUserById(userId);
            if (user?.email) {
                const fullName = `${user.firstName} ${user.lastName}`;
                await sendBookingCancellationEmail(user.email, fullName, updated);
            }
        } catch (emailError) {
            console.error("Failed to send cancellation email:", emailError);
        }

        return updated;
    }
}