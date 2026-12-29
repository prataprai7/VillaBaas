import { isoDay, listNights } from "./date.util";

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
export function usualNightPrice({ price, pricing }: PricedVilla, night: Date): number | undefined {
    const isUsualDay = !pricing?.days?.length || pricing.days.includes(night.getUTCDay());
    return (isUsualDay ? price : pricing?.otherDaysPrice) || undefined;
}

/**
 * The full price of a stay. Keep in step with frontend/lib/pricing.ts, which
 * shows the same total before the guest books.
 */
export function priceStay(villa: PricedVilla, checkIn: Date, checkOut: Date, guests: number): StayPrice {
    const nights = listNights(checkIn, checkOut);
    const { pricing } = villa;
    const own = new Map(villa.nightPrices?.map(({ night, price }) => [night, price]));

    const extraGuests = pricing ? Math.max(0, guests - pricing.guestsIncluded) : 0;
    const extraGuestPrice = pricing?.extraGuestPrice ?? 0;

    const prices = nights.map((night) => own.get(isoDay(night)) ?? usualNightPrice(villa, night));
    const hasGap = prices.some((price) => !price);

    if (hasGap && villa.price <= 0) return { known: false, reason: "onRequest" };
    if (extraGuests > 0 && !extraGuestPrice) return { known: false, reason: "guests" };
    if (hasGap) return { known: false, reason: "days" };
    return { known: true, total: prices.reduce<number>((sum, price) => sum + price! + extraGuests * extraGuestPrice, 0) };
}

/** Prices as hosts fill them in, under Calendar and prices or for a new villa. */
export interface UsualPrices {
    price: number;
    weekendDays: number[];
    weekendPrice?: number;
    guestsIncluded: number;
    extraGuestPrice?: number;
}

/** The same, the way a villa keeps them. */
export function usualPricing(prices: UsualPrices, maxGuests: number, guestsFrom = 1): { price: number; pricing: VillaPricing } {
    const { price, weekendDays, weekendPrice, guestsIncluded, extraGuestPrice } = prices;
    return {
        price,
        pricing: {
            guestsFrom: Math.min(guestsFrom, guestsIncluded),
            guestsIncluded,
            ...(weekendDays.length > 0 && {
                days: [0, 1, 2, 3, 4, 5, 6].filter((day) => !weekendDays.includes(day)),
                otherDaysPrice: weekendPrice,
            }),
            ...(guestsIncluded < maxGuests && extraGuestPrice && { extraGuestPrice }),
        },
    };
}
