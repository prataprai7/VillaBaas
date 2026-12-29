import { BookingMongoRepository } from "../repositories/booking.repository";
import { IBooking } from "../models/booking.model";
import { HttpException } from "../exceptions/http-exception";
import * as mail from "../services/email.service";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { BookedNightMongoRepository } from "../repositories/booked-night.repository";
import { CreateBookingDTO } from "../dtos/booking.dto";
import { IVilla } from "../models/villa.model";
import { nightsBetween, toNepalDay } from "../utils/date.util";
import { amountDue, amountPaid, BookingView, refundOnCancel, stageOf, viewBooking } from "../utils/booking-view.util";
import { priceStay, UnknownPriceReason } from "../utils/pricing.util";
import { mailGuest } from "../utils/mail-guest.util";
import { mailHost } from "../utils/mail-host.util";
import mongoose from "mongoose";

const PAY_AT_PROPERTY = "cash";
const MAX_NIGHTS = 90;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
// How long unpaid dates are kept for a guest who is about to pay.
const PAYMENT_HOLD_MS = 30 * MINUTE_MS;
// How much longer dates are kept while Khalti checks a payment.
const PENDING_HOLD_MS = DAY_MS;

export const DATES_TAKEN = "These dates are already booked. Please choose other dates";

const UNKNOWN_PRICE: Record<UnknownPriceReason, string> = {
    onRequest: "This villa gives its price on request, so it can't be booked online yet",
    guests:    "We don't have this villa's price for a group this size yet. Please choose fewer guests",
    days:      "We don't have this villa's price for all of these nights yet. Please choose other days",
};

const bookingRepository = new BookingMongoRepository();
const villaRepository   = new VillaMongoRepository();
const nightRepository   = new BookedNightMongoRepository();

type StayChoice = Pick<CreateBookingDTO, "villaId" | "villaName" | "location" | "checkIn" | "checkOut" | "guests">;
type NewBooking = IBooking & { villaId: mongoose.Types.ObjectId };

export class BookingService {
    private async findVillaToBook(data: StayChoice): Promise<IVilla> {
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
    async holdNights(booking: IBooking, expiresAt: Date | null): Promise<void> {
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

    /** Checks a stay and works out its price. Everything but the guest's own choices comes from the villa. */
    async planStay(userId: string, data: StayChoice): Promise<{ villa: IVilla; stay: NewBooking }> {
        const checkIn  = toNepalDay(data.checkIn);
        const checkOut = toNepalDay(data.checkOut);
        const nights   = nightsBetween(checkIn, checkOut);
        if (nights <= 0) throw new HttpException(400, "Check-out must be after check-in");
        if (nights > MAX_NIGHTS) throw new HttpException(400, `A stay can be at most ${MAX_NIGHTS} nights`);
        if (checkIn < toNepalDay(new Date())) throw new HttpException(400, "Check-in date has already passed");

        const villa = await this.findVillaToBook(data);
        if (data.guests > villa.guests)
            throw new HttpException(400, `This villa takes at most ${villa.guests} guests`);

        const price = priceStay(villa, checkIn, checkOut, data.guests);
        if (!price.known) throw new HttpException(400, UNKNOWN_PRICE[price.reason]);

        const stay = {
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
            pricePerNight: Math.round(price.total / nights),
            totalPrice:    price.total,
            status:        "unpaid",
        } as NewBooking;
        return { villa, stay };
    }

    // Books without asking the host, for the full price. The mobile app uses it;
    // the website sends a request instead (stay-request.service.ts).
    async createBooking(userId: string, data: CreateBookingDTO): Promise<BookingView> {
        const { stay } = await this.planStay(userId, data);
        const payAtProperty = data.paymentMethod === PAY_AT_PROPERTY;
        const booking = (payAtProperty ? { ...stay, paymentMethod: PAY_AT_PROPERTY } : stay) as IBooking;

        await this.holdNights(booking, payAtProperty ? null : new Date(Date.now() + PAYMENT_HOLD_MS));
        try {
            const saved = await bookingRepository.create(booking);
            if (payAtProperty) await mailHost(saved, (to) => mail.sendHostBookedEmail(to, saved));
            return viewBooking(saved);
        } catch (error) {
            await nightRepository.release(booking._id);
            throw error;
        }
    }

    async getUserBookings(userId: string): Promise<BookingView[]> {
        return (await bookingRepository.findByUser(userId)).map(viewBooking);
    }

    async getBookingById(bookingId: string, userId: string): Promise<BookingView> {
        return viewBooking(await this.findOwn(bookingId, userId));
    }

    async findOwn(bookingId: string, userId: string): Promise<IBooking> {
        const booking = await bookingRepository.findById(bookingId);
        if (!booking) throw new HttpException(404, "Booking not found");
        if (booking.userId.toString() !== userId)
            throw new HttpException(403, "Forbidden — not your booking");
        return booking;
    }

    // Called before a Khalti payment starts. Makes sure the guest can pay now,
    // keeps the dates while they do, and says how much to ask for.
    async prepareKhaltiPayment(bookingId: string, userId: string): Promise<{ booking: IBooking; amount: number }> {
        const booking = await this.findOwn(bookingId, userId);
        const stage = stageOf(booking);
        if (stage === "requested")
            throw new HttpException(400, "The host hasn't confirmed your dates yet");
        if (stage === "expired")
            throw new HttpException(400, "The time to pay has run out. Please ask for your dates again");

        const amount = amountDue(booking);
        if (!["unpaid", "confirmed", "booked"].includes(stage) || amount <= 0)
            throw new HttpException(400, "This booking is not payable");
        // Its price was never checked against the villa, so it can't be paid.
        if (!booking.villaId)
            throw new HttpException(400, "This booking is out of date. Please book the villa again");
        if (booking.checkIn < toNepalDay(new Date()))
            throw new HttpException(400, "Check-in date has already passed");
        if (stage === "confirmed" && booking.request!.payBy! < new Date())
            throw new HttpException(400, "The time to pay has run out. Please ask for your dates again");

        if (stage !== "booked") await this.keepDates(booking, PAYMENT_HOLD_MS);
        return { booking, amount };
    }

    // Remembers which Khalti payment belongs to this booking, and keeps the
    // dates until a little after that payment's link stops working.
    async recordKhaltiPayment(booking: IBooking, pidx: string, amount: number, linkLifetimeSeconds: number): Promise<void> {
        await bookingRepository.addKhaltiAttempt(booking._id.toString(), {
            pidx,
            amount,
            startedAt: new Date(),
            state: "open",
        });
        if (booking.status !== "unpaid") return; // the dates are already the guest's
        const linkHoldMs = (Number(linkLifetimeSeconds) || 0) * 1000 + 5 * MINUTE_MS;
        await this.keepDates(booking, Math.max(PAYMENT_HOLD_MS, linkHoldMs));
    }

    // Khalti has the payment but isn't sure of it yet.
    async keepWhilePending(booking: IBooking, pidx: string): Promise<void> {
        await bookingRepository.setAttemptState(booking._id.toString(), pidx, "pending");
        if (booking.status === "unpaid") await this.keepDates(booking, PENDING_HOLD_MS);
    }

    private async keepDates(booking: IBooking, holdMs: number): Promise<void> {
        // Paying at the property keeps the dates until the guest cancels.
        if (booking.paymentMethod === PAY_AT_PROPERTY) return this.holdNights(booking, null);
        const until = new Date(Math.max(Date.now() + holdMs, booking.holdUntil?.getTime() ?? 0));
        await this.holdNights(booking, until);
        if (booking.request) await bookingRepository.extendHold(booking._id.toString(), until);
    }

    // A pidx may only pay for the booking it was created for. Without this, one
    // payment could be used for several bookings with the same total.
    async findForKhaltiPayment(bookingId: string, userId: string, pidx: string): Promise<IBooking> {
        const booking = await this.findOwn(bookingId, userId);
        if (!booking.khaltiPidxs?.includes(pidx))
            throw new HttpException(400, "This payment does not belong to this booking");
        return booking;
    }

    // Called once Khalti has confirmed the payment. Checks the amount Khalti
    // received against what we asked for before counting it.
    async confirmKhaltiPayment(bookingId: string, pidx: string, verifiedAmountNPR: number): Promise<BookingView> {
        const booking = await bookingRepository.findById(bookingId);
        if (!booking) throw new HttpException(404, "Booking not found");

        // Asked again about a payment that is already counted or being returned.
        if (isCounted(booking, pidx)) return viewBooking(booking);

        const asked = booking.khaltiAttempts?.find((attempt) => attempt.pidx === pidx)?.amount ?? booking.totalPrice;
        // Guard against floating point cents mismatches with a tiny epsilon
        if (Math.abs(asked - verifiedAmountNPR) > 0.5) {
            throw new HttpException(
                400,
                `Paid amount (NPR ${verifiedAmountNPR}) does not match booking total (NPR ${asked})`
            );
        }

        if (booking.status === "cancelled")
            return this.failWithRefundDue(bookingId, pidx, "This booking was cancelled");
        if (asked > booking.totalPrice - amountPaid(booking) + 0.5)
            return this.failWithRefundDue(bookingId, pidx, "Booking has already been paid");

        const isFirst = booking.status === "unpaid";
        if (isFirst) {
            // The hold may have run out if the guest came back late.
            try {
                await this.holdNights(booking, null);
            } catch (error) {
                if (error instanceof HttpException && error.status === 409)
                    return this.failWithRefundDue(bookingId, pidx, "Someone else has booked these dates");
                throw error;
            }
        }

        const updated = await bookingRepository.addPayment(booking, { pidx, amount: asked, paidAt: new Date() });
        if (!updated) {
            // Something else changed the booking just now: a second copy of this
            // request, another payment, or a cancellation.
            const current = (await bookingRepository.findById(bookingId))!;
            if (isCounted(current, pidx)) return viewBooking(current);
            if (current.status === "cancelled") {
                await nightRepository.release(booking._id);
                return this.failWithRefundDue(bookingId, pidx, "This booking was cancelled");
            }
            return this.confirmKhaltiPayment(bookingId, pidx, verifiedAmountNPR);
        }
        await bookingRepository.setAttemptState(bookingId, pidx, "paid");

        await mailGuest(updated, (to, name) =>
            isFirst ? mail.sendBookingConfirmationEmail(to, name, updated) : mail.sendPaidInFullEmail(to, name, updated)
        );
        if (isFirst) await mailHost(updated, (to) => mail.sendHostBookedEmail(to, updated));
        return viewBooking(updated);
    }

    // Khalti has the guest's money but the booking can't use it. Keep a record
    // so the team can send it back.
    private async failWithRefundDue(bookingId: string, pidx: string, reason: string): Promise<never> {
        await bookingRepository.addRefundDue(bookingId, pidx);
        await bookingRepository.setAttemptState(bookingId, pidx, "paid");
        console.error(`Refund due: booking ${bookingId}, Khalti payment ${pidx} (${reason})`);
        throw new HttpException(409, `${reason}. We received your payment, so please contact us for a refund`);
    }

    async cancelBooking(bookingId: string, userId: string): Promise<BookingView> {
        const booking = await this.findOwn(bookingId, userId);
        const stage = stageOf(booking);
        if (stage === "cancelled" || stage === "declined" || stage === "expired")
            throw new HttpException(400, "Booking is already cancelled");
        // Bookings without refund rules, which were paid in full before we had any.
        if (booking.status === "paid" && !booking.terms?.refundUntil)
            throw new HttpException(400, "Cannot cancel a paid booking");
        if (stage === "completed" || (stage === "booked" && booking.checkIn <= toNepalDay(new Date())))
            throw new HttpException(400, "Your stay has started, so it can't be cancelled here");

        const updated = await bookingRepository.markCancelled(booking, refundOnCancel(booking));
        if (!updated) throw new HttpException(409, "Your booking changed just now. Please look at it again");
        await nightRepository.release(updated._id);

        await mailGuest(updated, (to, name) => mail.sendBookingCancellationEmail(to, name, updated));
        // The host never heard of a booking that was left before paying.
        if (stage !== "unpaid" || booking.paymentMethod === PAY_AT_PROPERTY)
            await mailHost(updated, (to) => mail.sendHostCancelledEmail(to, updated));
        return viewBooking(updated);
    }
}

const isCounted = (booking: IBooking, pidx: string) =>
    booking.khaltiPaidPidx === pidx || Boolean(booking.payments?.some((payment) => payment.pidx === pidx));
