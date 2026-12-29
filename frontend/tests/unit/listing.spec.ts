import { expect, test } from "@playwright/test";
import { earningMonths, roundTop } from "../../lib/earnings-chart";
import { Earning, sortEarnings } from "../../lib/host";
import { createI18n } from "../../lib/i18n/create-i18n";
import { draftOfListing, draftOfVilla, findProblems, includedOf, listingBody, OwnVilla, VillaDraft, villaBody, withCover } from "../../lib/listing";

const full: VillaDraft = {
  ...draftOfListing(undefined, "Sita Gurung"),
  photos: ["a", "b", "c", "d", "e"],
  name: "Hill House",
  place: "pokhara",
  exactAddress: "Ward 18, Methlang",
  description: "A quiet house above the lake.",
  guests: 8,
  rooms: 3,
  beds: 5,
  baths: 2,
  amenities: ["Garden"],
  price: "22,400",
  advance: "percent 50",
  refundDays: "14",
  hostPhone: "+977 9800000000",
};

test("a new villa needs everything, and a full one is ready", () => {
  expect(Object.keys(findProblems(draftOfListing(), true))).toEqual([
    "photos", "name", "place", "exactAddress", "description", "counts", "amenities", "price", "advance", "refundDays", "hostName", "hostPhone",
  ]);
  expect(findProblems(full, true)).toEqual({});
});

test("some fields are only needed because of others", () => {
  expect(findProblems({ ...full, place: "other" }, true)).toEqual({ area: "form.needArea" });
  expect(findProblems({ ...full, weekendDays: [5, 6] }, true)).toEqual({ weekendPrice: "cal.priceProblem" });
  expect(findProblems({ ...full, extraGuestPrice: "abc" }, true)).toEqual({}); // not asked for when everyone is included
  expect(findProblems({ ...full, guestsIncluded: 4, extraGuestPrice: "abc" }, true)).toEqual({ extraGuestPrice: "cal.extraProblem" });
});

test("an unfinished villa is saved without what can't be right yet", () => {
  const body = listingBody({ ...full, price: "12", description: "x".repeat(500), otherRules: "No shoes\n\n Quiet after 10 PM ", advance: "", guests: 0 });
  expect(body.prices).toEqual({ weekendDays: [] });
  expect(body.description).toHaveLength(400);
  expect(body.otherRules).toEqual(["No shoes", "Quiet after 10 PM"]);
  expect([body.advancePercent, body.guests]).toEqual([undefined, undefined]);
});

test("the price is for everyone until the host says otherwise", () => {
  expect(listingBody(full).prices).toEqual({ price: 22400, weekendDays: [], guestsIncluded: 8 });
  expect(includedOf({ guests: 10, guestsIncluded: 0 })).toBe(10);
  expect(includedOf({ guests: 3, guestsIncluded: 4 })).toBe(3);
});

test("a villa on the site keeps rules of its own", () => {
  const villa = {
    _id: "v", visible: true, name: "Old House", area: "Nagarkot", photos: ["a"], description: "An older house with a view.",
    guests: 4, rooms: 2, baths: 1, amenities: [], otherRules: ["No shoes"], terms: { advanceAmount: 8000 }, price: 0,
    hostName: "Sita Gurung", hostPhone: "9800000000",
  } as OwnVilla;
  const draft = draftOfVilla(villa);
  expect(findProblems(draft, false)).toEqual({}); // nobody counted the beds
  expect(villaBody(draft).terms).toEqual({ advanceAmount: 8000 });
  expect(villaBody({ ...draft, advance: "percent 20", refundDays: "7" }).terms).toEqual({ advancePercent: 20, refundDays: 7 });
  expect(villaBody(draft).rules).toBeUndefined();
});

test("a photo moves to the front", () => {
  expect(withCover(["a", "b", "c"], "c")).toEqual(["c", "a", "b"]);
});

const stay = (id: string, checkIn: string, checkOut: string, net: number, cancelled = false) =>
  ({ _id: id, checkIn: `${checkIn}T00:00:00.000Z`, checkOut: `${checkOut}T00:00:00.000Z`, net, cancelled }) as Earning;
const TODAY = "2027-01-15";
const stays = [
  stay("past", "2026-12-28", "2027-01-02", 100),
  stay("now", "2027-01-14", "2027-01-16", 200),
  stay("next", "2027-02-01", "2027-02-03", 300),
  stay("late", "2027-02-10", "2027-02-12", 50, true),
];

test("a stay is finished on the day the guest leaves, and a cancelled one at once", () => {
  const { finished, coming } = sortEarnings(stays, TODAY);
  expect(finished.map((e) => e._id)).toEqual(["late", "past"]);
  expect(coming.map((e) => e._id)).toEqual(["now", "next"]);
  expect(sortEarnings([stay("out", "2027-01-10", TODAY, 1)], TODAY).finished).toHaveLength(1);
});

test("months count from the day of arrival, and go further when a stay does", () => {
  const months = earningMonths(stays, TODAY, createI18n("en"));
  expect(months).toHaveLength(9);
  expect(months.find((m) => m.title === "December 2026")).toMatchObject({ label: "Dec", finished: 100, coming: 0 });
  expect(months.find((m) => m.isNow)).toMatchObject({ title: "January 2027", coming: 200 });
  expect(months.find((m) => m.title === "February 2027")).toMatchObject({ finished: 50, coming: 300 });
  expect(earningMonths([stay("far", "2027-06-10", "2027-06-12", 1)], TODAY, createI18n("en"))).toHaveLength(11);
  // Nepali months start in the middle of ours.
  expect(earningMonths(stays, TODAY, createI18n("ne")).reduce((sum, m) => sum + m.finished + m.coming, 0)).toBe(650);
});

test("the chart ends at a round number", () => {
  expect([0, 7, 130_500, 64_000, 100_000].map(roundTop)).toEqual([0, 8, 200_000, 80_000, 100_000]);
});
