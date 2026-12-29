import "server-only";
import type { Booking } from "./bookings-api";

// Inside Docker the website reaches the API by another address than visitors do.
const API_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";

/** A booking as the team sees it. */
export interface TeamBooking extends Booking {
  /** Null when the account was deleted. A plain id in answers to a change. */
  userId: { firstName: string; lastName: string; email: string } | null;
  /** Khalti payments the booking could not use, to be sent back. */
  khaltiRefundsDue: string[];
  khaltiAttempts?: { pidx: string; amount: number }[];
}

export async function callTeamApi<T>(token: string, path = "", method = "GET", body?: object): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1/admin/bookings${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  const answer = await res.json();
  if (!res.ok || !answer.success) throw new Error(answer.message || "Something went wrong");
  return answer.data;
}
