import { DeclineReason, IBooking } from "../models/booking.model";
import { HttpException } from "../exceptions/http-exception";
import { AcceptRequestDTO, StayRequestDTO } from "../dtos/booking.dto";
import { BookingMongoRepository } from "../repositories/booking.repository";
import { BookedNightMongoRepository } from "../repositories/booked-night.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { BookingService } from "./booking.service";
import { VillaService } from "./villa.service";
import * as mail from "./email.service";
import { newBookingCode } from "../utils/booking-code.util";
import { BookingView, stageOf, viewBooking } from "../utils/booking-view.util";
import { toNepalDay } from "../utils/date.util";
import { mailGuest } from "../utils/mail-guest.util";
import { mailHost } from "../utils/mail-host.util";
import { stayTerms } from "../utils/terms.util";

const DAY_MS = 24 * 60 * 60 * 1000;
const ANSWER_MS = DAY_MS; // the host has a day to answer
const PAY_MS = DAY_MS;    // and the guest a day to pay
const MOST_WAITING = 5;
const TEAM_LIST_LENGTH = 300;

const bookingRepository = new BookingMongoRepository();
const nightRepository = new BookedNightMongoRepository();
const villaRepository = new VillaMongoRepository();
const bookingService = new BookingService();
const villaService = new VillaService();

/** A stay the guest asks the host for. The dates are kept only once the host says yes. */
export class StayRequestService {
    async send(userId: string, data: StayRequestDTO): Promise<BookingView> {
        const { villa, stay } = await bookingService.planStay(userId, data);

        const open = (await bookingRepository.findOpenRequests(userId)).filter((booking) =>
            ["requested", "confirmed"].includes(stageOf(booking))
        );
        const same = open.some(
            (booking) =>
                booking.villaId?.equals(villa._id) && booking.checkIn < stay.checkOut && booking.checkOut > stay.checkIn
        );
        if (same) throw new HttpException(409, "You already asked for these dates. See your request in My trips");
        if (open.length >= MOST_WAITING)
            throw new HttpException(409, `You can have ${MOST_WAITING} requests open at a time. Cancel one first`);

        const taken = await villaService.getTakenNights(villa._id.toString(), stay.checkIn, stay.checkOut);
        if (taken.length > 0) throw new HttpException(409, "These dates are already booked. Please choose other dates");

        const sentAt = new Date();
        const booking = await bookingRepository.create({
            ...stay,
            code: newBookingCode(),
            terms: stayTerms(villa.terms, stay.totalPrice, stay.checkIn),
            request: {
                guestName: data.guestName,
                phone:     data.phone,
                arrival:   data.arrival,
                message:   data.message || undefined,
                sentAt,
                answerBy:  new Date(sentAt.getTime() + ANSWER_MS),
            },
        } as Partial<IBooking>);

        const told = await mailHost(booking, (to) => mail.sendHostRequestEmail(to, booking));
        await mail.sendTeamRequestEmail(booking, told).catch((error) => console.error("Failed to email the team:", error));
        return viewBooking(booking);
    }

    // For the team, which answers for hosts who don't log in themselves.

    async listForTeam() {
        const bookings = await bookingRepository.findForTeam(TEAM_LIST_LENGTH);
        const withHost = new Set(await villaRepository.findWithActiveOwner());
        return bookings.map((booking) => ({
            ...viewBooking(booking),
            host: booking.host,
            hostAnswers: withHost.has(String(booking.villaId)),
        }));
    }

    /** One booking, with what the villa already told us, to fill in the answer. */
    async getForTeam(id: string) {
        const booking = await this.find(id);
        return {
            ...viewBooking(booking),
            host: booking.host ?? (booking.villaId && (await villaRepository.getHost(booking.villaId.toString()))),
        };
    }

    async accept(id: string, data: AcceptRequestDTO): Promise<BookingView> {
        const booking = await this.findWaiting(id);
        const today = toNepalDay(new Date());
        if (booking.checkIn < today) throw new HttpException(400, "The check-in date has already passed");

        const advance = booking.terms?.advance ?? data.advance;
        const refundUntil =
            booking.terms?.refundUntil ??
            (data.refundDays === undefined ? undefined : new Date(booking.checkIn.getTime() - data.refundDays * DAY_MS));
        if (!advance) throw new HttpException(400, "Enter how much the host asks for first");
        if (advance > booking.totalPrice) throw new HttpException(400, "The advance can't be more than the total price");
        if (!refundUntil) throw new HttpException(400, "Enter until how many days before arrival cancelling is free");

        const payBy = new Date(Date.now() + PAY_MS);
        await bookingService.holdNights(booking, payBy);
        const host = { name: data.hostName, phone: data.hostPhone };
        const address = await villaRepository.getExactAddress(booking.villaId!.toString());
        const accepted = await bookingRepository.acceptRequest(id, payBy, { ...host, ...(address && { address }) }, { advance, refundUntil });
        if (!accepted) {
            // The guest cancelled, or someone else answered. Their answer decides about the dates.
            const current = await this.find(id);
            if (stageOf(current) !== "confirmed") await nightRepository.release(current._id);
            throw new HttpException(409, "This request changed just now. Please look at it again");
        }
        await villaRepository.setHost(booking.villaId!.toString(), host);

        await mailGuest(accepted, (to, name) => mail.sendRequestAcceptedEmail(to, name, accepted));
        return viewBooking(accepted);
    }

    async decline(id: string, reason?: DeclineReason): Promise<BookingView> {
        await this.findWaiting(id);
        const declined = await bookingRepository.declineRequest(id, reason);
        if (!declined) throw new HttpException(409, "This request changed just now. Please look at it again");

        await mailGuest(declined, (to, name) => mail.sendRequestClosedEmail(to, name, declined));
        return viewBooking(declined);
    }

    /** Notes that the team returned money in Khalti: what a cancelled booking gives back, or a payment that wasn't used. */
    async markRefundSent(id: string, pidx?: string): Promise<BookingView> {
        const updated = pidx
            ? await bookingRepository.removeRefundDue(id, pidx)
            : await bookingRepository.markRefundSent(id);
        if (!updated) throw new HttpException(400, "There is no refund to send for this booking");
        return viewBooking(updated);
    }

    private async find(id: string): Promise<IBooking> {
        const booking = await bookingRepository.findById(id);
        if (!booking) throw new HttpException(404, "Booking not found");
        return booking;
    }

    private async findWaiting(id: string): Promise<IBooking> {
        const booking = await this.find(id);
        if (stageOf(booking) !== "requested") throw new HttpException(400, "This request is no longer waiting for an answer");
        return booking;
    }
}
