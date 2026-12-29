import type { Villa } from "./api/villas-api";
import type { I18n } from "./i18n/create-i18n";
import type { MessageKey } from "./i18n/messages";

export const PLACES = [
  { key: "pokhara", name: "Pokhara" },
  { key: "dhulikhel", name: "Dhulikhel" },
  { key: "nagarkot", name: "Nagarkot" },
  { key: "shivapuri", name: "Shivapuri" },
  { key: "panauti", name: "Panauti" },
  { key: "dakshinkali", name: "Dakshinkali" },
  { key: "chitlang", name: "Chitlang" },
  { key: "dahachowk", name: "Dahachowk" },
] as const;

export type PlaceKey = (typeof PLACES)[number]["key"];

export const placeName = (key: PlaceKey) => PLACES.find((p) => p.key === key)!.name;
export const isPlaceKey = (key?: string | null): key is PlaceKey => PLACES.some((p) => p.key === key);

export const CATEGORIES = ["all", "pool", "mtn", "afr", "tree", "fam", "city", "cozy"] as const;
export type Category = (typeof CATEGORIES)[number];

/** The parts of a villa that cards, the list and the map need. */
export interface VillaSummary {
  id: string;
  href: string;
  slug?: string;
  name: string;
  area: string;
  place?: PlaceKey;
  price: number;
  pricing?: Villa["pricing"];
  guests: number;
  rooms: number;
  categories: string[];
  rating: number;
  reviews: number;
  externalRating?: Villa["externalRating"];
  img: string;
}

/** Villas added in the admin panel have no place key, so their address decides. */
function findPlace(villa: Villa): PlaceKey | undefined {
  if (isPlaceKey(villa.place)) return villa.place;
  const text = `${villa.location} ${villa.address}`.toLowerCase();
  return PLACES.find((p) => text.includes(p.key))?.key;
}

function findCategories(villa: Villa): string[] {
  if (villa.categories?.length) return villa.categories;
  const amenities = villa.amenities.join(" ").toLowerCase();
  return [/\bpool\b/.test(amenities) && "pool", /mountain|himalaya/.test(amenities) && "mtn"].filter(
    (c): c is string => Boolean(c)
  );
}

export const villaHref = (villa: Pick<Villa, "slug" | "_id">) => `/villas/${villa.slug || villa._id}`;

export function summarize(villa: Villa): VillaSummary {
  return {
    id: villa._id,
    href: villaHref(villa),
    slug: villa.slug,
    name: villa.name,
    area: villa.area || villa.location.replace(/,\s*Nepal$/i, ""),
    place: findPlace(villa),
    price: villa.price,
    pricing: villa.pricing,
    guests: villa.guests,
    rooms: villa.rooms,
    categories: findCategories(villa),
    rating: villa.rating,
    reviews: villa.reviews,
    externalRating: villa.externalRating,
    img: villa.photos?.[0]?.url || villa.img,
  };
}

/** Who the starting price is for: "1–2 guests", or null when it is for any group. */
export function priceGroup({ pricing }: Pick<VillaSummary, "pricing">, i18n: I18n): string | null {
  if (!pricing) return null;
  const to = pricing.guestsIncluded;
  // With a price for each extra guest, the starting price is for exactly this many.
  const from = pricing.extraGuestPrice ? to : pricing.guestsFrom ?? 1;
  return from === to
    ? i18n.plural("price.guest", "price.guests", to)
    : i18n.t("price.guestRange", { from, to });
}

export function describePrice(villa: Pick<VillaSummary, "price" | "pricing">, i18n: I18n) {
  if (villa.price <= 0) return { amount: i18n.t("price.onRequest"), who: "", perNight: "" };
  const who = priceGroup(villa, i18n);
  const days = villa.pricing?.days?.length ? i18n.weekdays(villa.pricing.days) : null;
  return {
    amount: i18n.money(villa.price, villa.pricing?.approximate),
    who: !who ? "" : days ? i18n.t("price.whoDays", { who, days }) : who,
    perNight: !who
      ? i18n.t("price.perNightAny")
      : days
        ? i18n.t("price.perNightDays", { who, days })
        : i18n.t("price.perNight", { who }),
  };
}

export function describeRating(
  { externalRating, rating, reviews }: Pick<VillaSummary, "externalRating" | "rating" | "reviews">,
  i18n: I18n
): string | null {
  if (externalRating) {
    const { score, outOf, source } = externalRating;
    return i18n.t("rating.outOf", { score, of: outOf, site: source });
  }
  if (!reviews) return null;
  const score = i18n.number(rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return i18n.t(reviews === 1 ? "rating.review" : "rating.reviews", { score, n: reviews });
}

export const bedrooms = (n: number, i18n: I18n) => i18n.plural("size.bedroom", "size.bedrooms", n);
export const guestCount = (n: number, i18n: I18n) => i18n.plural("price.guest", "price.guests", n);
export const categoryLabel = (category: Category): MessageKey => `cat.${category}`;
export const placeLine = (place: PlaceKey): MessageKey => `place.${place}`;

/** Lowest known starting price among these villas, or null. */
export function lowestPrice(villas: VillaSummary[]): number | null {
  const prices = villas.map((v) => v.price).filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : null;
}
