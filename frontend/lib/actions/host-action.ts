"use server";

import { revalidatePath } from "next/cache";
import { callHostApi, HostAnswer } from "../api/host-server";
import type { DeclineReason } from "../api/bookings-api";
import type { BlockReason, UsualPrices } from "../host";

async function change(method: "PATCH" | "PUT", path: string, body: object): Promise<HostAnswer> {
  const answer = await callHostApi(method, path, body);
  // After a refusal too: the booking may have changed in the meantime. The villa's own page shows the prices.
  revalidatePath("/", "layout");
  return answer.ok ? { ok: true } : answer;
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

export const savePrices = async (villaId: string, prices: UsualPrices) =>
  change("PUT", at("villas", villaId, "prices"), prices);
