import { listNights, weekday } from "./dates";

/**
 * What a villa's `price` covers. Same rules as backend/src/utils/pricing.util.ts,
 * which works out what the guest really pays. Change both together.
 */
export interface VillaPricing {
  guestsFrom?: number;
  guestsIncluded: number;
  days?: number[];
  otherDaysPrice?: number;
  extraGuestPrice?: number;
  approximate?: boolean;
}

/** Another price for one night, such as a festival. `night` is a day like "2027-01-08". */
export interface NightPrice {
  night: string;
  price: number;
}

export interface PricedVilla {
  price: number;
  pricing?: VillaPricing | null;
  nightPrices?: NightPrice[] | null;
}

export type UnknownPriceReason = "onRequest" | "guests" | "days";

export type StayPrice =
  | { known: true; total: number }
  | { known: false; reason: UnknownPriceReason };

/** What a night costs when the host didn't give it a price of its own. */
export function usualNightPrice({ price, pricing }: PricedVilla, night: string): number | undefined {
  const isUsualDay = !pricing?.days?.length || pricing.days.includes(weekday(night));
  return (isUsualDay ? price : pricing?.otherDaysPrice) || undefined;
}

function priceNights(villa: PricedVilla, nights: string[], guests: number): StayPrice {
  const { pricing } = villa;
  const own = new Map(villa.nightPrices?.map(({ night, price }) => [night, price]));

  const extraGuests = pricing ? Math.max(0, guests - pricing.guestsIncluded) : 0;
  const extraGuestPrice = pricing?.extraGuestPrice ?? 0;

  const prices = nights.map((night) => own.get(night) ?? usualNightPrice(villa, night));
  const hasGap = prices.some((price) => !price);

  if (hasGap && villa.price <= 0) return { known: false, reason: "onRequest" };
  if (extraGuests > 0 && !extraGuestPrice) return { known: false, reason: "guests" };
  if (hasGap) return { known: false, reason: "days" };
  return { known: true, total: prices.reduce<number>((sum, price) => sum + price! + extraGuests * extraGuestPrice, 0) };
}

/** The price of one night for the whole group, or why we don't know it. */
export const priceNight = (villa: PricedVilla, night: string, guests: number): StayPrice =>
  priceNights(villa, [night], guests);

export const priceStay = (villa: PricedVilla, checkIn: string, checkOut: string, guests: number): StayPrice =>
  priceNights(villa, listNights(checkIn, checkOut), guests);

export interface PriceLine {
  nights: number;
  total: number;
  days: number[]; // weekdays with this price
}

/** The price of a stay in parts: nights that cost the same together, and guests above the usual group. */
export function splitStay(villa: PricedVilla, checkIn: string, checkOut: string, guests: number) {
  const included = villa.pricing?.guestsIncluded ?? guests;
  const extraGuests = Math.max(0, guests - included);
  const nights = listNights(checkIn, checkOut);

  const lines = new Map<number, PriceLine>();
  for (const night of nights) {
    const price = priceNight(villa, night, Math.min(guests, included));
    if (!price.known) continue;
    const line = lines.get(price.total) ?? { nights: 0, total: 0, days: [] };
    line.nights += 1;
    line.total += price.total;
    if (!line.days.includes(weekday(night))) line.days.push(weekday(night));
    lines.set(price.total, line);
  }
  return {
    lines: [...lines.values()],
    extraGuests,
    extraTotal: extraGuests * (villa.pricing?.extraGuestPrice ?? 0) * nights.length,
  };
}
