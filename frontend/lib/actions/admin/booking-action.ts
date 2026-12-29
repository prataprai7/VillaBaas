"use server";

import { revalidatePath } from "next/cache";
import type { TeamBooking } from "@/lib/api/admin-bookings";
import { callTeamApi, Result, runForTeam } from "@/lib/api/admin-server";

const change = async (id: string, what: string, body: object = {}): Promise<Result> => {
  const result = await runForTeam((token) => callTeamApi(token, `/bookings/${encodeURIComponent(id)}/${what}`, "PATCH", body));
  // After an error too: the booking may have changed in the meantime.
  revalidatePath("/admin/bookings");
  return result.ok ? { ok: true, data: undefined } : result;
};

export const listTeamBookings = async () => runForTeam((token) => callTeamApi<TeamBooking[]>(token, "/bookings"));

/** The host we already know for this villa, to fill in the answer. */
export const findHost = async (id: string) =>
  runForTeam(async (token) => (await callTeamApi<TeamBooking>(token, `/bookings/${encodeURIComponent(id)}`)).host ?? null);

export interface HostAnswer {
  hostName: string;
  hostPhone: string;
  advance?: number;
  refundDays?: number;
}

export const acceptRequest = async (id: string, answer: HostAnswer) => change(id, "accept", answer);
export const declineRequest = async (id: string) => change(id, "decline");
export const markRefundSent = async (id: string, pidx?: string) => change(id, "refund-sent", pidx ? { pidx } : {});
