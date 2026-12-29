import { IBooking } from "../models/booking.model";
import { amountPaid, stageOf } from "./booking-view.util";
import { hostShare } from "./fee.util";

/**
 * What a booking brings its host. Null when it brings nothing: a request, or a
 * stay that was cancelled in time. When a guest cancels too late for a refund,
 * what they paid is shared like the price of a stay.
 */
export function earningOf(booking: IBooking, villaId: string) {
    const stage = stageOf(booking);
    const paysAtVilla = booking.paymentMethod === "cash" && stage === "unpaid";
    const isCancelled = stage === "cancelled";
    const kept = amountPaid(booking) - (booking.refund?.amount ?? 0);
    if (isCancelled ? kept <= 0 : !paysAtVilla && stage !== "booked" && stage !== "completed") return null;

    const total = isCancelled ? kept : booking.totalPrice;
    const guest = booking.userId as unknown as { firstName?: string; lastName?: string } | null;
    return {
        _id: booking._id.toString(),
        villaId,
        code: booking.code,
        guestName: booking.request?.guestName ?? [guest?.firstName, guest?.lastName].filter(Boolean).join(" "),
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        guests: booking.guests,
        cancelled: isCancelled,
        paysAtVilla,
        total,
        paid: isCancelled ? kept : amountPaid(booking),
        ...hostShare(total),
    };
}
