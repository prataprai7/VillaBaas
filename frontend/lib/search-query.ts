import { readStay } from "./dates";
import { CATEGORIES, Category, isPlaceKey, PlaceKey } from "./villas";

export const PRICE_BANDS = ["", "low", "mid", "high"] as const;
export const SORTS = ["picks", "low", "high", "guests"] as const;
export type PriceBand = (typeof PRICE_BANDS)[number];
export type Sort = (typeof SORTS)[number];

export const MOST_GUESTS = 30;

export interface VillaSearch {
  place: PlaceKey | "";
  checkIn: string;
  checkOut: string;
  guests: number; // 0 is any number
  price: PriceBand;
  category: Category;
  sort: Sort;
}

export const EMPTY_SEARCH: VillaSearch = {
  place: "",
  checkIn: "",
  checkOut: "",
  guests: 0,
  price: "",
  category: "all",
  sort: "picks",
};

const pick = <T extends string>(allowed: readonly T[], value: string | null, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

const readGuests = (value: string | null) => {
  const guests = Number(value);
  return Number.isInteger(guests) && guests > 0 && guests <= MOST_GUESTS ? guests : 0;
};

/** The search is kept in the address, so a visitor can share it or come back to it. */
export function readSearch(params: URLSearchParams): VillaSearch {
  const place = params.get("place");
  return {
    place: isPlaceKey(place) ? place : "",
    ...readStay(params.get("checkIn"), params.get("checkOut")),
    guests: readGuests(params.get("guests")),
    price: pick(PRICE_BANDS, params.get("price"), ""),
    category: pick(CATEGORIES, params.get("kind"), "all"),
    sort: pick(SORTS, params.get("sort"), "picks"),
  };
}

export function writeSearch(search: Partial<VillaSearch>): string {
  const params = new URLSearchParams();
  if (search.place) params.set("place", search.place);
  if (search.checkIn && search.checkOut) {
    params.set("checkIn", search.checkIn);
    params.set("checkOut", search.checkOut);
  }
  if (search.guests) params.set("guests", String(search.guests));
  if (search.price) params.set("price", search.price);
  if (search.category && search.category !== "all") params.set("kind", search.category);
  if (search.sort && search.sort !== "picks") params.set("sort", search.sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}
