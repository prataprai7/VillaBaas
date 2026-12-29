import "server-only";
import { notFound, redirect } from "next/navigation";
import { withNext } from "@/lib/next-path";
import type { Booking } from "./bookings-api";
import { getServerToken } from "./server-cookies";

// Inside Docker the website reaches the API by another address than visitors do.
const API_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";
const TIMEOUT_MS = 10_000; // the API can take a while to wake up

/** Sends a visitor who isn't logged in to log in first, and back to `path` after that. */
export async function requireLogin(path: string): Promise<string> {
  return (await getServerToken()) ?? redirect(withNext("/login", path));
}

async function get<T>(apiPath: string, pagePath: string): Promise<T> {
  const token = await requireLogin(pagePath);
  const res = await fetch(`${API_URL}/api/v1/auth/bookings${apiPath}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.ok) return (await res.json()).data;

  const { message = "" } = await res.json().catch(() => ({}));
  // The API answers 500 for a login that is too old.
  if (res.status === 401 || /jwt|token/i.test(message)) redirect(withNext("/login", pagePath));
  // Someone else's booking looks the same as one that doesn't exist.
  if (res.status === 403 || res.status === 404) notFound();
  throw new Error(`The bookings could not be loaded (${res.status})`);
}

export const fetchMyBookings = (pagePath: string) => get<Booking[]>("/my", pagePath);

export async function fetchBooking(id: string, pagePath: string): Promise<Booking> {
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  return get<Booking>(`/${id}`, pagePath);
}
