/**
 * Where to go after logging in, from ?next=. Only addresses on this site are
 * used, so a link can't send someone to another site after they log in.
 */
export function readNextPath(search: string): string | null {
  const next = new URLSearchParams(search).get("next");
  if (!next || !next.startsWith("/") || /^\/[/\\]/.test(next) || /[\\\u0000-\u001f]/.test(next)) return null;
  return next;
}

/** Adds ?next= to a log in or sign up address, when there is one to pass on. */
export function withNext(path: string, next: string | null): string {
  if (!next) return path;
  return `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
}
