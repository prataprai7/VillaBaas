import { test, expect } from "@playwright/test";
import { cardSizes } from "../../components/villas/card-rows";
import { countNights, isDay, listNights, readStay, todayInNepal } from "../../lib/dates";
import { MESSAGES } from "../../lib/i18n/messages";
import { toNepaliDate } from "../../lib/i18n/nepali-calendar";
import { afterLogin, safeNext, withNext } from "../../lib/next-path";
import { readSearch, writeSearch } from "../../lib/search-query";

test("days are counted without a time zone", () => {
  expect(countNights("2027-01-30", "2027-02-02")).toBe(3);
  expect(listNights("2027-01-30", "2027-02-01")).toEqual(["2027-01-30", "2027-01-31"]);
  expect(isDay("2027-02-30")).toBe(false);
  // 18:30 UTC is already the next day in Nepal
  expect(todayInNepal(new Date("2027-01-01T18:30:00Z"))).toBe("2027-01-02");
  expect(readStay("2020-01-01", "2020-01-03")).toEqual({ checkIn: "", checkOut: "" });
});

test("dates in the Nepali calendar", () => {
  expect(toNepaliDate("2025-04-14")).toMatchObject({ year: 2082, month: 0, day: 1 });
});

test("after log in, only addresses on this site are followed", () => {
  expect(safeNext("/villas?guests=2")).toBe("/villas?guests=2");
  expect(safeNext("/login-tips")).toBe("/login-tips");
  const bad = ["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "villas", "", undefined, ["/villas"]];
  for (const next of bad) expect(safeNext(next)).toBeNull();
  // Nobody is sent back to a page for logging in
  for (const next of ["/login", "/signup?next=%2Ftrips", "/reset-password/abc"]) expect(safeNext(next)).toBeNull();

  expect(withNext("/login", "/a?b=1")).toBe("/login?next=%2Fa%3Fb%3D1");
  expect(withNext("/login", null)).toBe("/login");
  expect(afterLogin("/villas", { role: "admin" })).toBe("/villas");
  expect(afterLogin(null, { role: "admin" })).toBe("/admin");
  expect(afterLogin(null, { role: "user", isHost: true })).toBe("/host");
  expect(afterLogin(null, { role: "user" })).toBe("/trips");
});

test("a search survives the address, and nonsense is ignored", () => {
  const search = readSearch(new URLSearchParams("place=pokhara&guests=4&price=low&kind=pool&sort=high"));
  expect(readSearch(new URLSearchParams(writeSearch(search)))).toEqual(search);
  expect(writeSearch(readSearch(new URLSearchParams("place=paris&guests=-3&price=x&sort=y")))).toBe("");
});

test("no villa is left alone beside an empty space", () => {
  const widths = { third: 1, wide: 2, half: 1.5, full: 3 };
  for (let count = 0; count <= 40; count++) {
    const sizes = cardSizes(count);
    expect(sizes).toHaveLength(count);
    expect(sizes.reduce((sum, size) => sum + widths[size], 0) % 3).toBe(0);
  }
});

test("every text exists in both languages with the same values to fill in", () => {
  const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, [english, nepali]] of Object.entries(MESSAGES)) {
    expect(english && nepali, key).toBeTruthy();
    expect(holes(nepali), key).toEqual(holes(english));
  }
});
