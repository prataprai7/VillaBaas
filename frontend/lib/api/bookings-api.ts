import { getTokenCookie } from "@/lib/api/cookies";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";
const BOOKINGS = "/api/v1/auth/bookings";
const KHALTI = "/api/v1/payments/khalti";

/** Where a booking is. The backend works it out (booking-view.util.ts). */
export type BookingStage =
  | "requested"
  | "declined"
  | "expired"
  | "confirmed"
  | "unpaid"
  | "booked"
  | "completed"
  | "cancelled";

export const ARRIVALS = ["afternoon", "evening", "late", "unknown"] as const;
export type Arrival = (typeof ARRIVALS)[number];

export const DECLINE_REASONS = ["dates", "guests", "repairs", "other"] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];

/** Moments are ISO texts. Days of a stay are too, always at midnight UTC: read them with `dayOf`. */
export interface Booking {
  _id: string;
  villaId?: string; // missing on older bookings
  villaName: string;
  location: string;
  image: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  totalPrice: number;
  paymentMethod?: string;
  createdAt: string;

  stage: BookingStage;
  amountPaid: number;
  /** What can be paid now: the advance, the rest, or the full price. */
  amountDue: number;

  code?: string;
  // Only on stays the guest asked the host for.
  request?: {
    guestName: string;
    phone: string;
    arrival: Arrival;
    message?: string;
    sentAt: string;
    answerBy: string;
    answeredAt?: string;
    /** Missing when the team answered for the host. */
    declineReason?: DeclineReason;
    payBy?: string;
  };
  terms?: { advance?: number; refundUntil?: string };
  /** With the exact address once the stay is booked. */
  host?: { name: string; phone: string; address?: string };
  payments: { pidx: string; amount: number; paidAt: string }[];
  refund?: { amount: number; dueAt: string; sentAt?: string };
}

export const dayOf = (iso: string) => iso.slice(0, 10);

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(path: string, method = "GET", body?: object): Promise<T> {
  const token = getTokenCookie();
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  const answer = await res.json();
  if (!res.ok || !answer.success) throw new ApiError(answer.message || "Request failed", res.status);
  return answer.data;
}

// The server looks up the villa and works out the price itself.
export interface StayRequest {
  villaId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  phone: string;
  arrival: Arrival;
  message?: string;
}

export const sendStayRequest = (request: StayRequest) => call<Booking>(`${BOOKINGS}/requests`, "POST", request);

export const cancelBooking = (id: string) => call<Booking>(`${BOOKINGS}/${id}/cancel`, "PATCH");

export const startKhaltiPayment = (bookingId: string) =>
  call<{ payment_url: string }>(`${KHALTI}/initiate`, "POST", { bookingId });

/** The booking when the payment is complete, or only Khalti's status for it. */
export const checkKhaltiPayment = (bookingId: string, pidx: string) =>
  call<Booking | { status: string }>(`${KHALTI}/verify?${new URLSearchParams({ pidx, bookingId })}`);
