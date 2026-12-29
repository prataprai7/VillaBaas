"use server";

import { revalidatePath } from "next/cache";
import { API_BASE } from "../api/endpoint";
import { getServerToken } from "../api/server-cookies";
import type { DeclineReason } from "../api/bookings-api";
import type { BlockReason } from "../host";

/** `message` is the server's own, in English. Without one, something went wrong on the way. */
export type HostAnswer = { ok: true } | { ok: false; message?: string };

async function change(method: "PATCH" | "PUT", path: string, body: object): Promise<HostAnswer> {
  const token = await getServerToken();
  if (!token) return { ok: false, message: "Log in again to continue" };
  let answer: HostAnswer;
  try {
    const res = await fetch(`${API_BASE}/host${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const { message } = await res.json();
    answer = res.ok ? { ok: true } : { ok: false, message: res.status < 500 ? message : undefined };
  } catch (error) {
    console.error("The API did not answer a host", error);
    answer = { ok: false };
  }
  // After a refusal too: the booking may have changed in the meantime. The villa's own page shows the prices.
  revalidatePath("/", "layout");
  return answer;
}

const at = (kind: "bookings" | "villas", id: string, what: string) => `/${kind}/${encodeURIComponent(id)}/${what}`;

export const acceptStay = async (id: string, terms: { advance?: number; refundDays?: number }) =>
  change("PATCH", at("bookings", id, "accept"), terms);

export const declineStay = async (id: string, reason: DeclineReason) =>
  change("PATCH", at("bookings", id, "decline"), { reason });

export const blockNights = async (villaId: string, nights: string[], reason: BlockReason) =>
  change("PUT", at("villas", villaId, "nights"), { open: false, nights, reason });

/** Without a price, nights keep the price they have. */
export const openNights = async (villaId: string, nights: string[], price?: number | "usual") =>
  change("PUT", at("villas", villaId, "nights"), { open: true, nights, price });

export interface UsualPrices {
  price: number;
  weekendDays: number[];
  weekendPrice?: number;
  guestsIncluded: number;
  extraGuestPrice?: number;
}
export const savePrices = async (villaId: string, prices: UsualPrices) =>
  change("PUT", at("villas", villaId, "prices"), prices);
