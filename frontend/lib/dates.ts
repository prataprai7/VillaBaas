/**
 * Days are plain "2027-01-08" strings, the way the API sends and takes them,
 * so a visitor's own time zone can never move a stay by a day.
 */
const DAY_MS = 86_400_000;

export const toUtc = (day: string): Date => new Date(`${day}T00:00:00Z`);
export const toDay = (date: Date): string => date.toISOString().slice(0, 10);

export const addDays = (day: string, count: number): string =>
  toDay(new Date(toUtc(day).getTime() + count * DAY_MS));

/** 0 is Sunday. */
export const weekday = (day: string): number => toUtc(day).getUTCDay();

export const countNights = (checkIn: string, checkOut: string): number =>
  Math.round((toUtc(checkOut).getTime() - toUtc(checkIn).getTime()) / DAY_MS);

export const listNights = (checkIn: string, checkOut: string): string[] =>
  Array.from({ length: Math.max(0, countNights(checkIn, checkOut)) }, (_, i) => addDays(checkIn, i));

export const todayInNepal = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(now);

/** True for a real date written like 2027-01-08. */
export function isDay(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && toDay(date) === value;
}

/** Dates from a link are only used when they make a stay that hasn't started yet. */
export function readStay(checkIn?: string | null, checkOut?: string | null) {
  const ok = isDay(checkIn) && isDay(checkOut) && checkIn < checkOut && checkIn >= todayInNepal();
  return ok ? { checkIn, checkOut } : { checkIn: "", checkOut: "" };
}
