"use server";

import { revalidatePath } from "next/cache";
import { apiWhoami } from "../api/auth";
import { callHostApi, HostAnswer } from "../api/host-server";
import { getServerToken, setServerAuthCookies } from "../api/server-cookies";
import type { Listing, listingBody, villaBody } from "../listing";

const at = (kind: "listings" | "villas", id: string, what = "") => `/${kind}/${encodeURIComponent(id)}${what}`;

/** Someone with a villa on its way is a host, and the menu then shows the host pages. */
async function becomeHost(): Promise<void> {
  const token = await getServerToken();
  if (!token) return;
  try {
    await setServerAuthCookies(token, (await apiWhoami(token)).data);
  } catch (error) {
    console.error("The menu will show the host pages after the next login", error);
  }
}

/** Without an id, this starts a new villa. The answer has its id, also when only the first half worked. */
export async function saveListing(id: string | undefined, body: ReturnType<typeof listingBody>): Promise<HostAnswer & { id?: string }> {
  let listing = id;
  if (!listing) {
    const created = await callHostApi<Listing>("POST", "/listings");
    if (!created.ok) return created;
    listing = created.data._id;
    await becomeHost();
  }
  const saved = await callHostApi("PUT", at("listings", listing), body);
  revalidatePath("/host", "layout");
  return saved.ok ? { ok: true, id: listing } : { ...saved, id: listing };
}

async function act(method: "POST" | "DELETE", path: string): Promise<HostAnswer> {
  const answer = await callHostApi(method, path);
  revalidatePath("/host", "layout");
  return answer.ok ? { ok: true } : answer;
}

export const sendListing = async (id: string) => act("POST", at("listings", id, "/send"));
export const takeListingBack = async (id: string) => act("POST", at("listings", id, "/take-back"));
export const deleteListing = async (id: string) => act("DELETE", at("listings", id));

export async function saveVilla(id: string, body: ReturnType<typeof villaBody>): Promise<HostAnswer> {
  const answer = await callHostApi("PUT", at("villas", id), body);
  // Guests see the villa on several pages.
  revalidatePath("/", "layout");
  return answer.ok ? { ok: true } : answer;
}

/** The form holds the photo under "photo". */
export async function addPhoto(kind: "listings" | "villas", id: string, form: FormData): Promise<HostAnswer<{ url: string }>> {
  const answer = await callHostApi<{ url: string }>("POST", at(kind, id, "/photos"), form);
  return answer.ok ? { ok: true, url: answer.data.url } : answer;
}
