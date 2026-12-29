/** Pages that only make sense before logging in, so nobody is sent back to them. */
const BEFORE_LOGIN = /^\/(login|signup|forgot-password|reset-password)(?![^/?#])/;

/**
 * Where to go after logging in, from ?next=. Only addresses on this site are
 * used, so a link can't send someone to another site after they log in.
 */
export function safeNext(next: unknown): string | null {
  if (typeof next !== "string" || !next.startsWith("/")) return null;
  if (/^\/[/\\]/.test(next) || /[\\\u0000-\u001f]/.test(next) || BEFORE_LOGIN.test(next)) return null;
  return next;
}

/** Adds ?next= to a log in or sign up address, when there is one to pass on. */
export function withNext(path: string, next: string | null): string {
  if (!next) return path;
  return `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
}

/** The first page after logging in. */
export const afterLogin = (next: string | null, user: { role?: string; isHost?: boolean }) =>
  next ?? (user.role === "admin" ? "/admin" : user.isHost ? "/host" : "/trips");
