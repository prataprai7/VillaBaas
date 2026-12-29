import { listNights } from "./date.util";

/**
 * What a villa's `price` covers. `price` is for guestsFrom to guestsIncluded
 * people, on the weekdays in `days` (0 is Sunday; no list means every day).
 * Where the owner hasn't told us another price, we don't guess one.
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

/**
 * The full price of a stay. Keep in step with frontend/lib/pricing.ts, which
 * shows the same total before the guest books.
 */
export function priceStay(villa: PricedVilla, checkIn: Date, checkOut: Date, guests: number): StayPrice {
    if (villa.price <= 0) return { known: false, reason: "onRequest" };

    const nights = listNights(checkIn, checkOut);
    const { pricing } = villa;
    if (!pricing) return { known: true, total: villa.price * nights.length };

    const extraGuests = Math.max(0, guests - pricing.guestsIncluded);
    if (extraGuests > 0 && !pricing.extraGuestPrice) return { known: false, reason: "guests" };

    let total = extraGuests * (pricing.extraGuestPrice ?? 0) * nights.length;
    for (const night of nights) {
        const isUsualDay = !pricing.days?.length || pricing.days.includes(night.getUTCDay());
        const nightPrice = isUsualDay ? villa.price : pricing.otherDaysPrice;
        if (!nightPrice) return { known: false, reason: "days" };
        total += nightPrice;
    }
    return { known: true, total };
}
