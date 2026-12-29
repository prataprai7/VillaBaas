import type { PriceBand, Sort, VillaSearch } from "@/lib/search-query";
import type { VillaSummary } from "@/lib/villas";

export const BAND_LIMITS = { low: 15_000, high: 25_000 };

const inBand = (price: number, band: PriceBand) => {
  if (!band) return true;
  if (price <= 0) return false; // price on request
  if (band === "low") return price < BAND_LIMITS.low;
  if (band === "high") return price > BAND_LIMITS.high;
  return price >= BAND_LIMITS.low && price <= BAND_LIMITS.high;
};

/** Villas without a known price go last, whichever way prices are sorted. */
const SORTERS: Record<Sort, (a: VillaSummary, b: VillaSummary) => number> = {
  picks: () => 0,
  low: (a, b) => (a.price || Infinity) - (b.price || Infinity) || 0,
  high: (a, b) => b.price - a.price,
  guests: (a, b) => b.guests - a.guests,
};

export function filterVillas(villas: VillaSummary[], search: VillaSearch, unavailable: Set<string>): VillaSummary[] {
  return villas
    .filter(
      (v) =>
        (!search.place || v.place === search.place) &&
        v.guests >= search.guests &&
        inBand(v.price, search.price) &&
        (search.category === "all" || v.categories.includes(search.category)) &&
        !unavailable.has(v.id)
    )
    .sort(SORTERS[search.sort]);
}
