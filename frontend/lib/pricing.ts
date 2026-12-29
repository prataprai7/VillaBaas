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

export interface PricedVilla {
  price: number;
  pricing?: VillaPricing | null;
}

export type UnknownPriceReason = "onRequest" | "guests" | "days";

export type StayPrice =
  | { known: true; total: number }
  | { known: false; reason: UnknownPriceReason };

/** The price of one night for the whole group, or why we don't know it. */
export function priceNight(villa: PricedVilla, night: string, guests: number): StayPrice {
  if (villa.price <= 0) return { known: false, reason: "onRequest" };

  const { pricing } = villa;
  if (!pricing) return { known: true, total: villa.price };

  const extraGuests = Math.max(0, guests - pricing.guestsIncluded);
  if (extraGuests > 0 && !pricing.extraGuestPrice) return { known: false, reason: "guests" };

  const isUsualDay = !pricing.days?.length || pricing.days.includes(weekday(night));
  const nightPrice = isUsualDay ? villa.price : pricing.otherDaysPrice;
  if (!nightPrice) return { known: false, reason: "days" };

  return { known: true, total: nightPrice + extraGuests * (pricing.extraGuestPrice ?? 0) };
}

export function priceStay(villa: PricedVilla, checkIn: string, checkOut: string, guests: number): StayPrice {
  let total = 0;
  for (const night of listNights(checkIn, checkOut)) {
    const price = priceNight(villa, night, guests);
    if (!price.known) return price;
    total += price.total;
  }
  return { known: true, total };
}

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
