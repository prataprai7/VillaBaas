import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { HostEarnings, HostOverview } from "@/lib/host";
import type { Listing, OwnVilla } from "@/lib/listing";
import { withNext } from "@/lib/next-path";
import { API_BASE } from "./endpoint";
import { getServerToken } from "./server-cookies";

const TIMEOUT_MS = 10_000; // the API can take a while to wake up

/** Everything the host pages show. "login" when nobody is logged in, "none" for an account without a villa. */
export const fetchHost = cache(async (): Promise<HostOverview | "login" | "none"> => {
  const token = await getServerToken();
  if (!token) return "login";
  const res = await fetch(`${API_BASE}/host`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const { data, message = "" } = await res.json().catch(() => ({}));
  if (res.ok) return data.villas.length > 0 ? data : "none";
  // The API answers 500 for a login that is too old.
  if (res.status === 401 || /jwt|token/i.test(message)) return "login";
  if (res.status === 403) return "none";
  throw new Error(`The host pages could not be loaded (${res.status})`);
});

/** For a host page at `path`. Accounts without a villa go to where they can add one. */
export async function requireHost(path: string): Promise<HostOverview> {
  const host = await fetchHost();
  if (host === "login") redirect(withNext("/login", path));
  if (host === "none") redirect("/host/villa");
  return host;
}

/** `message` is the server's own, in English. Without one, something went wrong on the way. */
export type HostAnswer<T = object> = ({ ok: true } & T) | { ok: false; message?: string };

export async function callHostApi<T = unknown>(method: string, path: string, body?: object): Promise<HostAnswer<{ data: T }>> {
  const token = await getServerToken();
  if (!token) return { ok: false, message: "Log in again to continue" };
  const isForm = body instanceof FormData;
  try {
    const res = await fetch(`${API_BASE}/host${path}`, {
      method,
      headers: { ...(!isForm && { "Content-Type": "application/json" }), Authorization: `Bearer ${token}` },
      body: isForm ? body : body && JSON.stringify(body),
      cache: "no-store",
    });
    const { data, message } = await res.json();
    return res.ok ? { ok: true, data } : { ok: false, message: res.status < 500 ? message : undefined };
  } catch (error) {
    console.error("The API did not answer a host", error);
    return { ok: false };
  }
}

async function load<T>(path: string): Promise<T> {
  const answer = await callHostApi<T>("GET", path);
  if (!answer.ok) throw new Error(answer.message ?? "The host pages could not be loaded");
  return answer.data;
}

/** Villas this account is still filling in, or that the team is checking. */
export const fetchListings = cache(async () => load<Listing[]>("/listings"));
export const fetchOwnVilla = async (id: string) => load<OwnVilla>(`/villas/${encodeURIComponent(id)}`);
export const fetchEarnings = async () => load<HostEarnings>("/earnings");
