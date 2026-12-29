import { HIGHEST_PRICE, isPrice, readAmount, UsualPrices } from "./host";
import type { MessageKey } from "./i18n/messages";
import type { VillaPricing } from "./pricing";
import { isPlaceKey } from "./villas";

// The same limits as backend/src/dtos/villa-details.dto.ts.
export const MIN_PHOTOS = 5;
export const MAX_PHOTOS = 20;
export const MAX_DESCRIPTION = 400;
const MIN_DESCRIPTION = 20;
const MAX_RULES = 15;
const MAX_RULE = 160;

/** For a villa that is in none of the places we have a page for. */
export const OTHER_PLACE = "other";

/** What hosts can tick. The words go to the API as they are; their Nepali is in messages-listing.ts. */
export const AMENITIES = {
  outside: ["Private pool", "Mountain view", "Garden", "Barbecue", "Free parking", "Fire pit"],
  inside: ["Wi-Fi", "Air conditioning", "Heating", "Smart TV", "Fireplace", "Washing machine"],
  kitchen: ["Full kitchen", "Water purifier", "A cook on request"],
  safety: ["Security guard", "Backup power", "Fire extinguisher", "First-aid kit"],
} as const;
export const ALL_AMENITIES: readonly string[] = Object.values(AMENITIES).flat();

export const RULES = ["children", "pets", "smoking", "parties"] as const;
export type StayRules = Record<(typeof RULES)[number], boolean>;

export const COUNTS = ["guests", "rooms", "beds", "baths"] as const;
export type Count = (typeof COUNTS)[number];
export const MOST: Record<Count, number> = { guests: 60, rooms: 40, beds: 100, baths: 40 };

/** What a host can change on every villa, as the API has it. */
interface Details {
  _id: string;
  name?: string;
  place?: string;
  area?: string;
  exactAddress?: string;
  description?: string;
  photos: string[];
  guests?: number;
  rooms?: number;
  beds?: number;
  baths?: number;
  amenities?: string[];
  rules?: StayRules;
  otherRules?: string[];
  checkIn?: string;
  checkOut?: string;
  hostName?: string;
  hostPhone?: string;
}

/** A villa on its way to the site. */
export interface Listing extends Details {
  state: "draft" | "sent" | "changes";
  sentAt?: string;
  /** What the team wants changed. */
  note?: string;
  prices?: Partial<UsualPrices>;
  advancePercent?: number;
  refundDays?: number;
}

/** A villa on the site, for its own host. */
export interface OwnVilla extends Details {
  slug?: string;
  visible: boolean;
  name: string;
  area: string;
  terms: { advancePercent?: number; advanceAmount?: number; refundDays?: number };
  price: number;
  pricing?: VillaPricing;
}

/** What the form holds. Amounts stay as typed, and 0 rooms means not filled in yet. */
export interface VillaDraft extends Record<Count, number> {
  photos: string[];
  name: string;
  place: string;
  area: string;
  exactAddress: string;
  description: string;
  amenities: string[];
  price: string;
  weekendDays: number[];
  weekendPrice: string;
  /** 0 for everyone who fits. */
  guestsIncluded: number;
  extraGuestPrice: string;
  /** Older villas only have their rules in words. */
  rules?: StayRules;
  otherRules: string;
  checkIn: string;
  checkOut: string;
  /** "percent 50" or "amount 8000", and empty when it isn't known. */
  advance: string;
  refundDays: string;
  hostName: string;
  hostPhone: string;
}

const typed = (amount?: number) => amount?.toLocaleString("en-US") ?? "";

const common = (villa?: Partial<Details>) => ({
  photos: villa?.photos ?? [],
  name: villa?.name ?? "",
  place: villa?.place ?? "",
  area: villa?.area ?? "",
  exactAddress: villa?.exactAddress ?? "",
  description: villa?.description ?? "",
  guests: villa?.guests ?? 0,
  rooms: villa?.rooms ?? 0,
  beds: villa?.beds ?? 0,
  baths: villa?.baths ?? 0,
  amenities: villa?.amenities ?? [],
  otherRules: (villa?.otherRules ?? []).join("\n"),
  hostName: villa?.hostName ?? "",
  hostPhone: villa?.hostPhone ?? "",
});

export const advanceOf = (terms: { advancePercent?: number; advanceAmount?: number }) =>
  terms.advancePercent ? `percent ${terms.advancePercent}` : terms.advanceAmount ? `amount ${terms.advanceAmount}` : "";

export function draftOfListing(listing?: Listing, ownerName = ""): VillaDraft {
  const prices = listing?.prices;
  return {
    ...common(listing),
    hostName: listing?.hostName ?? ownerName,
    rules: listing?.rules ?? { children: true, pets: false, smoking: false, parties: false },
    checkIn: listing?.checkIn ?? "14:00",
    checkOut: listing?.checkOut ?? "11:00",
    price: typed(prices?.price),
    weekendDays: prices?.weekendDays ?? [],
    weekendPrice: typed(prices?.weekendPrice),
    guestsIncluded: prices?.guestsIncluded ?? 0,
    extraGuestPrice: typed(prices?.extraGuestPrice),
    advance: advanceOf(listing ?? {}),
    refundDays: listing?.refundDays?.toString() ?? "",
  };
}

export const draftOfVilla = (villa: OwnVilla): VillaDraft => ({
  ...common(villa),
  rules: villa.rules,
  checkIn: villa.checkIn ?? "",
  checkOut: villa.checkOut ?? "",
  price: "",
  weekendDays: [],
  weekendPrice: "",
  guestsIncluded: 0,
  extraGuestPrice: "",
  advance: advanceOf(villa.terms),
  refundDays: villa.terms.refundDays?.toString() ?? "",
});

export const ruleList = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

/** How many guests the price is for. */
export const includedOf = ({ guests, guestsIncluded }: Pick<VillaDraft, "guests" | "guestsIncluded">) =>
  guestsIncluded > 0 ? Math.min(guestsIncluded, guests) : guests;

const detailsOf = (draft: VillaDraft) => ({
  photos: draft.photos,
  description: draft.description.trim(),
  exactAddress: draft.exactAddress.trim(),
  guests: draft.guests || undefined,
  rooms: draft.rooms || undefined,
  beds: draft.beds || undefined,
  baths: draft.baths || undefined,
  amenities: draft.amenities,
  rules: draft.rules,
  otherRules: ruleList(draft.otherRules),
  checkIn: draft.checkIn || undefined,
  checkOut: draft.checkOut || undefined,
  hostName: draft.hostName.trim(),
  hostPhone: draft.hostPhone.trim(),
});

const cut = (text: string, length: number) => text.trim().slice(0, length);

/** What is filled in so far. Prices that can't be right yet stay out, and long texts are kept to what the API takes. */
export function listingBody(draft: VillaDraft) {
  const [price, weekendPrice, extra] = [draft.price, draft.weekendPrice, draft.extraGuestPrice].map(readAmount);
  const included = includedOf(draft);
  const [, percent] = draft.advance.split(" ");
  return {
    ...detailsOf(draft),
    description: cut(draft.description, MAX_DESCRIPTION),
    otherRules: ruleList(draft.otherRules).slice(0, MAX_RULES).map((rule) => rule.slice(0, MAX_RULE)),
    hostPhone: cut(draft.hostPhone, 20),
    name: draft.name.trim(),
    place: draft.place || undefined,
    area: draft.area.trim(),
    prices: {
      ...(isPrice(price) && { price }),
      weekendDays: draft.weekendDays,
      ...(draft.weekendDays.length > 0 && isPrice(weekendPrice) && { weekendPrice }),
      ...(included > 0 && { guestsIncluded: included }),
      ...(included < draft.guests && extra && extra <= HIGHEST_PRICE && { extraGuestPrice: extra }),
    },
    advancePercent: percent ? Number(percent) : undefined,
    refundDays: draft.refundDays === "" ? undefined : Number(draft.refundDays),
  };
}

export function villaBody(draft: VillaDraft) {
  const [kind, amount] = draft.advance.split(" ");
  return {
    ...detailsOf(draft),
    terms: {
      ...(amount && { [kind === "amount" ? "advanceAmount" : "advancePercent"]: Number(amount) }),
      ...(draft.refundDays !== "" && { refundDays: Number(draft.refundDays) }),
    },
  };
}

export type Problems = Partial<Record<keyof VillaDraft | "counts", MessageKey>>;

const digits = (phone: string) => phone.replace(/\D/g, "").length;

/** What is missing or wrong. A villa that is on the site already keeps its name, place and prices. */
export function findProblems(draft: VillaDraft, isNew: boolean): Problems {
  const about = draft.description.trim().length;
  const rules = ruleList(draft.otherRules);
  const problems: Problems = {};
  const need = (field: keyof Problems, isFine: boolean, message: MessageKey) => {
    if (!isFine) problems[field] = message;
  };

  need("photos", draft.photos.length >= (isNew ? MIN_PHOTOS : 1), isNew ? "form.needPhotos" : "form.needPhoto");
  if (isNew) {
    need("name", draft.name.trim().length >= 2, "form.needName");
    need("place", draft.place === OTHER_PLACE || isPlaceKey(draft.place), "form.needPlace");
    need("area", draft.place !== OTHER_PLACE || draft.area.trim().length >= 2, "form.needArea");
    need("exactAddress", draft.exactAddress.trim().length >= 5, "form.needAddress");
  }
  need("description", about >= MIN_DESCRIPTION && about <= MAX_DESCRIPTION, "form.needAbout");
  // Nobody has counted the beds of older villas.
  need("counts", COUNTS.every((what) => draft[what] > 0 || (!isNew && what === "beds")), "form.needRooms");
  if (isNew) {
    const extra = readAmount(draft.extraGuestPrice);
    const asksExtra = includedOf(draft) < draft.guests && draft.extraGuestPrice.trim() !== "";
    need("amenities", draft.amenities.length > 0, "form.needThere");
    need("price", isPrice(readAmount(draft.price)), "cal.priceProblem");
    need("weekendPrice", draft.weekendDays.length === 0 || isPrice(readAmount(draft.weekendPrice)), "cal.priceProblem");
    need("extraGuestPrice", !asksExtra || Boolean(extra && extra <= HIGHEST_PRICE), "cal.extraProblem");
  }
  need("otherRules", rules.length <= MAX_RULES && rules.every((rule) => rule.length <= MAX_RULE), "form.tooManyRules");
  if (isNew) {
    need("advance", draft.advance !== "", "form.needAdvance");
    need("refundDays", draft.refundDays !== "", "form.needRefund");
  }
  need("hostName", draft.hostName.trim().length >= 2, "form.needHostName");
  need("hostPhone", /^\+?[\d\s()-]{7,20}$/.test(draft.hostPhone.trim()) && digits(draft.hostPhone) >= 7 && digits(draft.hostPhone) <= 15, "form.needPhone");
  return problems;
}

export type Section = "photos" | "name" | "counts" | "amenities" | "prices" | "rules" | "terms" | "contact";

/** In the order of the page. Each stands under the id form-<key>. */
export const SECTIONS: { key: Section; title: MessageKey; fields: (keyof Problems)[] }[] = [
  { key: "photos", title: "form.photos", fields: ["photos"] },
  { key: "name", title: "form.name", fields: ["name", "place", "area", "exactAddress", "description"] },
  { key: "counts", title: "form.rooms", fields: ["counts"] },
  { key: "amenities", title: "form.there", fields: ["amenities"] },
  { key: "prices", title: "form.prices", fields: ["price", "weekendPrice", "extraGuestPrice"] },
  { key: "rules", title: "villa.rules", fields: ["otherRules"] },
  { key: "terms", title: "villa.paying", fields: ["advance", "refundDays"] },
  { key: "contact", title: "form.contact", fields: ["hostName", "hostPhone"] },
];

/** Photos with one of them moved to the front, where the cover is. */
export const withCover = (photos: string[], cover: string) => [cover, ...photos.filter((photo) => photo !== cover)];
