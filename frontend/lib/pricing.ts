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
