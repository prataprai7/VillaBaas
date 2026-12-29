import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { HostOverview } from "@/lib/host";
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

/** For a host page at `path`. Null when the account has no villa: the layout explains that. */
export async function requireHost(path: string): Promise<HostOverview | null> {
  const host = await fetchHost();
  if (host === "login") redirect(withNext("/login", path));
  return host === "none" ? null : host;
}
