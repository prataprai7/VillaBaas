"use server";

import { revalidatePath } from "next/cache";
import type { SentListing } from "@/lib/api/admin-listings";
import { callTeamApi, Result, runForTeam } from "@/lib/api/admin-server";

export const listSentListings = async () => runForTeam((token) => callTeamApi<SentListing[]>(token, "/listings"));

/** `sentAt` says which version the team looked at. The API refuses when the host changed it since. */
const decide = async <T>(id: string, what: string, body: { sentAt: string; note?: string }): Promise<Result<T>> => {
  const result = await runForTeam((token) => callTeamApi<T>(token, `/listings/${encodeURIComponent(id)}/${what}`, "POST", body));
  // A villa that is approved shows up on the site.
  revalidatePath("/", "layout");
  return result;
};

export const approveListing = async (id: string, sentAt: string) =>
  decide<{ villaId: string; emailSent: boolean }>(id, "approve", { sentAt });
export const askForChanges = async (id: string, sentAt: string, note: string) =>
  decide<{ emailSent: boolean }>(id, "changes", { sentAt, note });
