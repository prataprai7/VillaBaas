import { addDays, toUtc } from "../dates";

/**
 * Bikram Sambat dates. The length of each month is set year by year, so the
 * table has to be extended before Baisakh 2086 (April 2029). Dates outside it
 * are shown in the international calendar.
 */
const FIRST_DAY = "2025-04-14"; // 1 Baisakh 2082
const MONTH_LENGTHS: Record<number, number[]> = {
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
};

export const NEPALI_MONTHS = ["वैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"];
export const NEPALI_WEEKDAYS = ["आइत", "सोम", "मंगल", "बुध", "बिही", "शुक्र", "शनि"];

export interface NepaliDate {
  year: number;
  month: number; // 0 is Baisakh
  day: number;
  monthLength: number;
}

export function toNepaliDate(day: string): NepaliDate | null {
  let left = Math.round((toUtc(day).getTime() - toUtc(FIRST_DAY).getTime()) / 86_400_000);
  if (left < 0) return null;
  for (const [year, lengths] of Object.entries(MONTH_LENGTHS)) {
    for (let month = 0; month < 12; month++) {
      if (left < lengths[month]) return { year: Number(year), month, day: left + 1, monthLength: lengths[month] };
      left -= lengths[month];
    }
  }
  return null;
}

/** First day of the Nepali month that is `offset` months after the one `day` is in, or before it with less than 0. */
export function startOfNepaliMonth(day: string, offset: number): string | null {
  let date = toNepaliDate(day);
  if (!date) return null;
  let start = addDays(day, 1 - date.day);
  for (let i = 0; i < offset; i++) {
    start = addDays(start, date.monthLength);
    date = toNepaliDate(start);
    if (!date) return null;
  }
  for (let i = 0; i > offset; i--) {
    const lastDay = addDays(start, -1);
    date = toNepaliDate(lastDay);
    if (!date) return null;
    start = addDays(lastDay, 1 - date.day);
  }
  return start;
}
