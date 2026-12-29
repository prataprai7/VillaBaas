import { IBooking } from "../models/booking.model";
import { amountPaid, BookingStage, stageOf } from "./booking-view.util";
import { hostShare } from "./fee.util";

const SAID_YES: BookingStage[] = ["confirmed", "booked", "completed"];

/**
 * A booking as the host of the villa gets it. Fields are listed one by one, so
 * that nothing about the guest or the payments slips through.
 */
export function viewForHost(booking: IBooking, villaId: string) {
    const { request, terms } = booking;
    const stage = stageOf(booking);
    const paysAtVilla = stage === "unpaid"; // the only unpaid ones a host gets to see
    const guest = booking.userId as unknown as { firstName?: string; lastName?: string } | null;
    return {
        _id: booking._id.toString(),
        villaId,
        code: booking.code,
        // To the host, a stay that is paid at the villa is as good as booked.
        stage: paysAtVilla ? "booked" : stage,
        paysAtVilla,
        guestName: request?.guestName ?? [guest?.firstName, guest?.lastName].filter(Boolean).join(" "),
        phone: SAID_YES.includes(stage) ? request?.phone : undefined,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        guests: booking.guests,
        arrival: request?.arrival,
        message: request?.message,
        sentAt: request?.sentAt ?? booking.createdAt,
        answerBy: request?.answerBy,
        answer: request?.answer,
        payBy: booking.holdUntil ?? request?.payBy,
        declineReason: request?.declineReason,
        advance: terms?.advance,
        refundUntil: terms?.refundUntil,
        total: booking.totalPrice,
        ...hostShare(booking.totalPrice),
        paid: amountPaid(booking),
    };
}

export type HostBooking = ReturnType<typeof viewForHost>;
