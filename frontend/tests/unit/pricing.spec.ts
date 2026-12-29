import { test, expect } from "@playwright/test";
import { priceNight, priceStay } from "../../lib/pricing";

// 2027-01-03 is a Sunday. Same cases as the backend's pricing tests.
const villa = { price: 10000, pricing: { guestsIncluded: 2, days: [0, 1, 2, 3, 4], otherDaysPrice: 12000, extraGuestPrice: 500 } };

test("adds up usual days, other days and extra guests", () => {
  expect(priceStay(villa, "2027-01-07", "2027-01-10", 2)).toEqual({ known: true, total: 10000 + 12000 + 12000 });
  expect(priceStay(villa, "2027-01-03", "2027-01-05", 4)).toEqual({ known: true, total: 2 * 11000 });
});

test("a villa without price rules costs its price a night", () => {
  expect(priceStay({ price: 8000 }, "2027-01-07", "2027-01-10", 9)).toEqual({ known: true, total: 24000 });
});

test("a night can have a price of its own", () => {
  const festival = { ...villa, nightPrices: [{ night: "2027-01-07", price: 15000 }] };
  expect(priceStay(festival, "2027-01-07", "2027-01-09", 3)).toEqual({ known: true, total: 15500 + 12500 });
  expect(priceNight({ price: 0, nightPrices: festival.nightPrices }, "2027-01-07", 2)).toEqual({ known: true, total: 15000 });
});

test("says why a price isn't known", () => {
  const starting = { price: 10000, pricing: { guestsIncluded: 2, days: [0, 1] } };
  expect(priceNight({ price: 0 }, "2027-01-03", 2)).toEqual({ known: false, reason: "onRequest" });
  expect(priceNight(starting, "2027-01-03", 3)).toEqual({ known: false, reason: "guests" });
  expect(priceNight(starting, "2027-01-08", 2)).toEqual({ known: false, reason: "days" });
});
