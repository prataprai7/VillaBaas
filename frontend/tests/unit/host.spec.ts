import { expect, test } from "@playwright/test";
import { Bar, blockedBars, clashOf, HostBooking, hostGets, HostVilla, placeBars, readAmount } from "../../lib/host";

const bar = (id: string, from: string, to: string): Bar => ({ id, kind: "asked", name: id, from, to });
const villa = { _id: "v", held: ["2027-01-10"], blocked: [{ night: "2027-01-20", reason: "own" }] } as unknown as HostVilla;
const asked = (id: string, checkIn: string, checkOut: string) =>
  ({ _id: id, villaId: "v", stage: "requested", checkIn: `${checkIn}T00:00:00.000Z`, checkOut: `${checkOut}T00:00:00.000Z` }) as HostBooking;

test("bars go from the middle of one day to the middle of another, and are cut off at the row", () => {
  const [first, second] = placeBars([bar("a", "2027-01-01", "2027-01-05"), bar("b", "2027-01-08", "2027-01-12")], "2027-01-03", 7);
  expect([first.start, first.end, first.line]).toEqual([0, 2.5, 0]);
  expect([second.start, second.end, second.line]).toEqual([5.5, 7, 0]);
  expect(placeBars([bar("a", "2027-01-20", "2027-01-22")], "2027-01-03", 7)).toEqual([]);
});

test("stays over the same nights go on two lines, one after the other on one", () => {
  const lines = (...bars: Bar[]) => placeBars(bars, "2027-01-03", 7).map((b) => b.line);
  expect(lines(bar("a", "2027-01-03", "2027-01-06"), bar("b", "2027-01-05", "2027-01-08"))).toEqual([0, 1]);
  expect(lines(bar("a", "2027-01-03", "2027-01-06"), bar("b", "2027-01-06", "2027-01-08"))).toEqual([0, 0]);
});

test("blocked nights in a row make one bar", () => {
  const blocked = ["2027-01-05", "2027-01-04", "2027-01-08"].map((night) => ({ night, reason: "own" as const }));
  expect(blockedBars({ ...villa, blocked }).map((b) => [b.from, b.to])).toEqual([["2027-01-04", "2027-01-06"], ["2027-01-08", "2027-01-09"]]);
});

test("a request clashes with taken nights and with other requests, but not with the day a guest leaves", () => {
  const mine = asked("a", "2027-01-11", "2027-01-13");
  expect(clashOf(mine, villa, [mine, asked("b", "2027-01-13", "2027-01-15")])).toEqual({ taken: false, others: [] });
  expect(clashOf(mine, villa, [mine, asked("b", "2027-01-12", "2027-01-15")]).others).toHaveLength(1);
  expect(clashOf(asked("a", "2027-01-09", "2027-01-11"), villa, []).taken).toBe(true);
  expect(clashOf(asked("a", "2027-01-19", "2027-01-21"), villa, []).taken).toBe(true);
});

test("amounts are read the way people type them", () => {
  expect([readAmount("22,400"), readAmount("२२,४००"), readAmount(" 950 ")]).toEqual([22400, 22400, 950]);
  expect([readAmount(""), readAmount("12.5"), readAmount("-5"), readAmount("abc")]).toEqual([null, null, null, null]);
  expect(hostGets(68800, 10)).toBe(61920);
});
