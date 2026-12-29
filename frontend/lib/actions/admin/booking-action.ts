"use server";

import { revalidatePath } from "next/cache";
import { callTeamApi, TeamBooking } from "@/lib/api/admin-bookings";
import { getServerToken } from "@/lib/api/server-cookies";

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };

async function run<T>(work: (token: string) => Promise<T>): Promise<Result<T>> {
  const token = await getServerToken();
  if (!token) return { ok: false, message: "Log in again to continue" };
  try {
    return { ok: true, data: await work(token) };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Something went wrong" };
  }
}

const change = async (id: string, what: string, body: object = {}): Promise<Result> => {
  const result = await run((token) => callTeamApi(token, `/${encodeURIComponent(id)}/${what}`, "PATCH", body));
  // After an error too: the booking may have changed in the meantime.
  revalidatePath("/admin/bookings");
  return result.ok ? { ok: true, data: undefined } : result;
};

export const listTeamBookings = async () => run((token) => callTeamApi<TeamBooking[]>(token));

/** The host we already know for this villa, to fill in the answer. */
export const findHost = async (id: string) =>
  run(async (token) => (await callTeamApi<TeamBooking>(token, `/${encodeURIComponent(id)}`)).host ?? null);

export interface HostAnswer {
  hostName: string;
  hostPhone: string;
  advance?: number;
  refundDays?: number;
}

export const acceptRequest = async (id: string, answer: HostAnswer) => change(id, "accept", answer);
export const declineRequest = async (id: string) => change(id, "decline");
export const markRefundSent = async (id: string, pidx?: string) => change(id, "refund-sent", pidx ? { pidx } : {});
