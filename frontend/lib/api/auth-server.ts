import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ServerI18n } from "@/lib/i18n/server";
import { afterLogin } from "@/lib/next-path";
import { apiWhoami, AuthUser } from "./auth";
import { getServerToken } from "./server-cookies";
import { fetchVillaOf } from "./villas-server";

/** Sends a visitor who is already logged in on, instead of asking them to log in again. */
export async function skipIfLoggedIn(next: string | null): Promise<void> {
  const token = await getServerToken();
  // Logging in draws the page once more; the form itself goes on then.
  if (!token || (await headers()).has("next-action")) return;
  let user: AuthUser;
  try {
    // An old login is refused here. Without asking, it would go back and forth between two pages.
    user = (await apiWhoami(token)).data;
  } catch {
    return;
  }
  redirect(afterLogin(next, user));
}

/** What the visitor was about to do, from the page they go back to. */
export async function reasonToLogIn(
  next: string | null,
  toBook: "login.toBook" | "signup.toBook",
  i18n: ServerI18n
): Promise<string | null> {
  const slug = next?.match(/^\/villas\/([a-z0-9-]+)\/book/)?.[1];
  if (slug) {
    const villa = await fetchVillaOf(slug);
    return villa && i18n.t(toBook, { villa: i18n.villa(villa.name) });
  }
  const isLogin = toBook === "login.toBook";
  if (next?.startsWith("/host/listing")) return i18n.t(isLogin ? "login.toList" : "signup.toList");
  if (!isLogin) return null;
  if (next?.startsWith("/host")) return i18n.t("login.toHost");
  return next?.startsWith("/trips") ? i18n.t("login.toTrips") : null;
}
