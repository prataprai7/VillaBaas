// ── SERVER-SIDE cookie helpers (Server Actions, middleware, RSC) ───────────────
import { cookies } from "next/headers";

import { SHORT_KEY, TOKEN_KEY, USER_KEY } from "./cookies";

const MAX_AGE = 60 * 60 * 24 * 30;

export async function getServerToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(TOKEN_KEY)?.value ?? null;
}

export async function getServerUser(): Promise<Record<string, unknown> | null> {
  const store = await cookies();
  const raw = store.get(USER_KEY)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Logs the browser in for 30 days, or until it closes when `keep` is false.
 * Without `keep` it stays as the visitor chose when logging in.
 */
export async function setServerAuthCookies(token: string, user: object, keep?: boolean): Promise<void> {
  const store = await cookies();
  const long = keep ?? !store.has(SHORT_KEY);
  const options = { path: "/", sameSite: "lax", httpOnly: false, ...(long && { maxAge: MAX_AGE }) } as const;

  store.set(TOKEN_KEY, token, options);
  // Plain JSON, no encodeURIComponent: must match the reader in cookies.ts
  store.set(USER_KEY, JSON.stringify(user), options);
  if (long) store.delete(SHORT_KEY);
  else store.set(SHORT_KEY, "1", options);
}

export async function clearServerAuthCookies(): Promise<void> {
  const store = await cookies();
  store.delete(TOKEN_KEY);
  store.delete(USER_KEY);
  store.delete(SHORT_KEY);
}
