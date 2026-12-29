import type { Booking } from "./bookings-api";

/** A booking as the team sees it. */
export interface TeamBooking extends Booking {
  /** Null when the account was deleted. A plain id in answers to a change. */
  userId: { firstName: string; lastName: string; email: string } | null;
  /** Khalti payments the booking could not use, to be sent back. */
  khaltiRefundsDue: string[];
  khaltiAttempts?: { pidx: string; amount: number }[];
  /** The host has an account and gets the request too. */
  hostAnswers?: boolean;
}
