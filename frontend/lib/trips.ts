import type { Booking } from "./api/bookings-api";
import { dayOf } from "./api/bookings-api";
import type { MessageKey } from "./i18n/messages";
import { villaHref } from "./villas";

/** Older bookings that are paid at the villa, not online. */
export const paysAtVilla = (booking: Booking) => booking.stage === "unpaid" && booking.paymentMethod === "cash";

/** The guest has to pay before the villa is theirs. */
export const waitsForPayment = (booking: Booking) =>
  booking.stage === "confirmed" || (booking.stage === "unpaid" && !paysAtVilla(booking));

export const refundUntil = (booking: Booking) =>
  booking.terms?.refundUntil ? dayOf(booking.terms.refundUntil) : undefined;

/** What the guest gets back if they cancel today. */
export const refundToday = (booking: Booking, today: string) => {
  const until = refundUntil(booking);
  return until && today <= until ? booking.amountPaid : 0;
};

export function canCancel(booking: Booking, today: string): boolean {
  if (dayOf(booking.checkIn) <= today) return false;
  if (booking.stage === "booked") return Boolean(refundUntil(booking));
  return ["requested", "confirmed", "unpaid"].includes(booking.stage);
}

export const hrefOfVilla = (booking: Booking) => (booking.villaId ? villaHref({ _id: booking.villaId }) : "/villas");

export interface Trips {
  toPay: Booking[];
  waiting: Booking[];
  coming: Booking[];
  past: Booking[];
  closed: Booking[];
}

export function sortTrips(bookings: Booking[]): Trips {
  const soonest = [...bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const latest = [...soonest].reverse();
  return {
    toPay: soonest.filter(waitsForPayment),
    waiting: soonest.filter((b) => b.stage === "requested"),
    coming: soonest.filter((b) => b.stage === "booked" || paysAtVilla(b)),
    past: latest.filter((b) => b.stage === "completed"),
    closed: latest.filter((b) => ["declined", "expired", "cancelled"].includes(b.stage)),
  };
}

const CLOSED: Partial<Record<Booking["stage"], MessageKey>> = {
  declined: "trips.stage.declined",
  expired: "trips.stage.expired",
  cancelled: "trips.stage.cancelled",
};
export const closedLabel = (booking: Booking): MessageKey => CLOSED[booking.stage] ?? "trips.stage.cancelled";
