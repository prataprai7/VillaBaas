import type { Arrival, BookingStage, DeclineReason } from "./api/bookings-api";
import { dayOf } from "./api/bookings-api";
import { addDays, countNights, listNights } from "./dates";
import type { NightPrice, VillaPricing } from "./pricing";

export const BLOCK_REASONS = ["own", "repairs", "elsewhere"] as const;
export type BlockReason = (typeof BLOCK_REASONS)[number];

/** A booking as the host gets it (backend: host-view.util.ts). */
export interface HostBooking {
  _id: string;
  villaId: string;
  code?: string;
  stage: Exclude<BookingStage, "unpaid">;
  paysAtVilla: boolean;
  guestName: string;
  /** Only once the host has said yes. */
  phone?: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  arrival?: Arrival;
  message?: string;
  sentAt: string;
  answerBy?: string;
  answer?: "accepted" | "declined";
  payBy?: string;
  declineReason?: DeclineReason;
  advance?: number;
  refundUntil?: string;
  total: number;
  fee: number;
  net: number;
  paid: number;
}

export interface HostVilla {
  _id: string;
  slug?: string;
  name: string;
  area: string;
  img: string;
  visible: boolean;
  guests: number;
  price: number;
  pricing?: VillaPricing;
  nightPrices: NightPrice[];
  checkIn?: string;
  blocked: { night: string; reason: BlockReason }[];
  /** Nights a guest has, or is paying for. */
  held: string[];
}

export interface HostOverview {
  feePercent: number;
  villas: HostVilla[];
  bookings: HostBooking[];
}

/** What a night costs when it has no price of its own. */
export interface UsualPrices {
  price: number;
  weekendDays: number[];
  weekendPrice?: number;
  guestsIncluded: number;
  extraGuestPrice?: number;
}

const LOWEST_PRICE = 1_000;
export const HIGHEST_PRICE = 1_000_000;
export const isPrice = (amount: number | null): amount is number =>
  amount !== null && amount >= LOWEST_PRICE && amount <= HIGHEST_PRICE;

/** What is left for the host. The same sum as hostShare in backend/src/utils/fee.util.ts. */
export const hostGets = (amount: number, feePercent: number) => amount - Math.round((amount * feePercent) / 100);

export function sortForHost(bookings: HostBooking[]) {
  const soonest = [...bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const having = (...stages: HostBooking["stage"][]) => soonest.filter((b) => stages.includes(b.stage));
  return {
    // The one that runs out first is on top.
    waiting: having("requested").sort((a, b) => (a.answerBy ?? "").localeCompare(b.answerBy ?? "")),
    paying: having("confirmed"),
    booked: having("booked"),
    closed: having("completed", "declined", "expired", "cancelled").reverse(),
  };
}

/** Guests who are there now or still to come. */
export const guestsFrom = (bookings: HostBooking[], today: string) =>
  sortForHost(bookings).booked.filter((b) => dayOf(b.checkOut) >= today);

export const isStaying = (booking: HostBooking, night: string) =>
  dayOf(booking.checkIn) <= night && night < dayOf(booking.checkOut);

/** Whole hours until `iso`, never less than 0. */
export const hoursLeft = (iso: string, now = Date.now()) => Math.max(0, Math.floor((Date.parse(iso) - now) / 3_600_000));

export interface Clash {
  /** These nights are gone, so the host can only say no. */
  taken: boolean;
  /** Others who asked for some of the same nights. */
  others: HostBooking[];
}

export function clashOf(booking: HostBooking, villa: HostVilla, bookings: HostBooking[]): Clash {
  const nights = listNights(dayOf(booking.checkIn), dayOf(booking.checkOut));
  const gone = new Set([...villa.held, ...villa.blocked.map((b) => b.night)]);
  return {
    taken: nights.some((night) => gone.has(night)),
    others: bookings.filter(
      (b) =>
        b._id !== booking._id &&
        b.villaId === booking.villaId &&
        b.stage === "requested" &&
        b.checkIn < booking.checkOut &&
        booking.checkIn < b.checkOut
    ),
  };
}

/** A stay drawn over the days, from the middle of the first day to the middle of the last. */
export interface Bar {
  id: string;
  kind: "booked" | "held" | "asked" | "blocked";
  /** Empty for blocked nights. */
  name: string;
  from: string;
  to: string;
}

const KINDS: Partial<Record<HostBooking["stage"], Bar["kind"]>> = {
  requested: "asked",
  confirmed: "held",
  booked: "booked",
  completed: "booked",
};

export const barsOf = (bookings: HostBooking[], villaId: string): Bar[] =>
  bookings
    .filter((b) => b.villaId === villaId && KINDS[b.stage])
    .map((b) => ({ id: b._id, kind: KINDS[b.stage]!, name: b.guestName, from: dayOf(b.checkIn), to: dayOf(b.checkOut) }));

export function blockedBars(villa: HostVilla): Bar[] {
  const bars: Bar[] = [];
  for (const { night } of [...villa.blocked].sort((a, b) => a.night.localeCompare(b.night))) {
    const last = bars[bars.length - 1];
    if (last?.to === night) last.to = addDays(night, 1);
    else bars.push({ id: night, kind: "blocked", name: "", from: night, to: addDays(night, 1) });
  }
  return bars;
}

export interface PlacedBar extends Bar {
  /** In days from the start of the row, so 0.5 is the middle of the first day. */
  start: number;
  end: number;
  /** Bars that would cover each other go on lines of their own. */
  line: number;
}

/** The bars in a row of `count` days, cut off at its ends. */
export function placeBars(bars: Bar[], first: string, count: number): PlacedBar[] {
  const lines: number[] = [];
  return bars
    .map((bar) => ({
      ...bar,
      start: Math.max(0, countNights(first, bar.from) + 0.5),
      end: Math.min(count, countNights(first, bar.to) + 0.5),
    }))
    .filter((bar) => bar.start < bar.end)
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .map((bar) => {
      const free = lines.findIndex((end) => end <= bar.start);
      const line = free < 0 ? lines.length : free;
      lines[line] = bar.end;
      return { ...bar, line };
    });
}

/** An amount as a person types it: "22,400" or "२२,४००". Null when it isn't a whole number. */
export function readAmount(text: string): number | null {
  const plain = text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966)).replace(/[,\s]/g, "");
  return /^\d{1,9}$/.test(plain) ? Number(plain) : null;
}

/** What one booking brings the host (backend: earning.util.ts). */
export interface Earning {
  _id: string;
  villaId: string;
  code?: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  /** Too late for a refund, so what the guest paid is shared. */
  cancelled: boolean;
  paysAtVilla: boolean;
  total: number;
  paid: number;
  fee: number;
  net: number;
}

export interface HostEarnings {
  feePercent: number;
  villas: { _id: string; name: string }[];
  earnings: Earning[];
}

/** Stays that are over, latest first, and those that aren't, soonest first. A cancelled stay is over at once. */
export function sortEarnings(earnings: Earning[], today: string) {
  const isOver = (e: Earning) => e.cancelled || dayOf(e.checkOut) <= today;
  const soonest = [...earnings].sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  return { finished: soonest.filter(isOver).reverse(), coming: soonest.filter((e) => !isOver(e)) };
}

export const sumOf = (earnings: Earning[], what: "total" | "net" | "fee" | "paid") => earnings.reduce((all, e) => all + e[what], 0);
