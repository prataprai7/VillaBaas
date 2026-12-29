import { Document } from "mongoose";
import { IBooking } from "../models/booking.model";
import { toNepalDay } from "./date.util";

/**
 * Where a booking is. `status` stays one of the four values that older clients
 * know; `stage` says more.
 */
export type BookingStage =
    | "requested"  // the host hasn't answered
    | "declined"
    | "expired"    // the host didn't answer, or the guest didn't pay in time
    | "confirmed"  // the host said yes, nothing is paid
    | "unpaid"     // made without asking the host, nothing is paid
    | "booked"
    | "completed"
    | "cancelled";

export type BookingView = Omit<IBooking, Exclude<keyof Document, "_id">> & {
    stage: BookingStage;
    amountPaid: number;
    /** What the guest can pay now, in NPR. */
    amountDue: number;
};

/** Works out the stage from the dates, so nothing has to run at the right moment to change it. */
export function stageOf(booking: IBooking, now = new Date()): BookingStage {
    const { request, status } = booking;
    if (request?.answer === "declined") return "declined";
    if (status === "cancelled") return "cancelled";
    if (status === "paid" || status === "completed")
        return booking.checkOut < now ? "completed" : "booked";
    if (!request) return "unpaid";
    if (!request.answer) return now > request.answerBy ? "expired" : "requested";
    return booking.holdUntil && now > booking.holdUntil ? "expired" : "confirmed";
}

export function amountPaid(booking: IBooking): number {
    if (booking.payments?.length) return booking.payments.reduce((sum, payment) => sum + payment.amount, 0);
    // Paid before payments were listed one by one, which was always the full price.
    return booking.status === "paid" || booking.status === "completed" ? booking.totalPrice : 0;
}

/** The next amount to pay: the advance, then the rest. All of it when it's too late for a refund. */
export function amountDue(booking: IBooking, now = new Date()): number {
    const paid = amountPaid(booking);
    const { advance, refundUntil } = booking.terms ?? {};
    const late = refundUntil !== undefined && toNepalDay(now) > refundUntil;
    const target = paid > 0 || late || advance === undefined ? booking.totalPrice : advance;
    return Math.max(0, target - paid);
}

/** What the guest gets back if they cancel now. */
export function refundOnCancel(booking: IBooking, now = new Date()): number {
    const { refundUntil } = booking.terms ?? {};
    return refundUntil !== undefined && toNepalDay(now) <= refundUntil ? amountPaid(booking) : 0;
}

const PAYABLE: BookingStage[] = ["confirmed", "unpaid", "booked"];
const OLD_STATUS: Partial<Record<BookingStage, IBooking["status"]>> = {
    completed: "completed",
    expired: "cancelled",
};

/** The booking as clients get it. */
export function viewBooking(booking: IBooking): BookingView {
    const plain = typeof booking.toObject === "function" ? booking.toObject() : { ...booking };
    const stage = stageOf(booking);
    // The host's number is for guests who have paid.
    if (stage !== "booked" && stage !== "completed") delete plain.host;
    return {
        ...plain,
        status: OLD_STATUS[stage] ?? booking.status,
        stage,
        amountPaid: amountPaid(booking),
        amountDue: PAYABLE.includes(stage) ? amountDue(booking) : 0,
    } as BookingView;
}
