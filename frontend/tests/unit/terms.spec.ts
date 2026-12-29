import { test, expect } from "@playwright/test";
import { splitStay } from "../../lib/pricing";
import { stayTerms } from "../../lib/terms";

const checkIn = "2027-01-20";

test("asks for a share or an amount, never more than the total", () => {
  expect(stayTerms({ advancePercent: 50, refundDays: 14 }, 67201, checkIn, "2026-12-29")).toEqual({
    advance: 33601,
    refundUntil: "2027-01-06",
  });
  expect(stayTerms({ advanceAmount: 8000, refundDays: 8 }, 5000, checkIn, "2026-12-29").advance).toBe(5000);
});

test("asks for the full price once it's too late for a refund", () => {
  const terms = { advancePercent: 20, refundDays: 8 };
  expect(stayTerms(terms, 10000, checkIn, "2027-01-12").advance).toBe(2000);
  expect(stayTerms(terms, 10000, checkIn, "2027-01-13").advance).toBe(10000);
});

test("doesn't guess what a host hasn't told us", () => {
  expect(stayTerms(undefined, 10000, checkIn, "2026-12-29")).toEqual({ advance: undefined, refundUntil: undefined });
});

test("splits a stay into nights with the same price and extra guests", () => {
  // 2027-01-07 is a Thursday.
  const villa = { price: 10000, pricing: { guestsIncluded: 2, days: [0, 1, 2, 3, 4], otherDaysPrice: 12000, extraGuestPrice: 500 } };
  expect(splitStay(villa, "2027-01-07", "2027-01-10", 4)).toEqual({
    lines: [
      { nights: 1, total: 10000, days: [4] },
      { nights: 2, total: 24000, days: [5, 6] },
    ],
    extraGuests: 2,
    extraTotal: 3000,
  });
});
