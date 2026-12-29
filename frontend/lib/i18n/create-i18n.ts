import { addDays, todayInNepal, toDay, toUtc, weekday } from "../dates";
import type { Lang } from "./config";
import { MESSAGES, MessageKey } from "./messages";
import { SERVER_MESSAGES_NE } from "./messages-booking";
import { HOST_SERVER_MESSAGES_NE } from "./messages-host";
import { LISTING_SERVER_MESSAGES_NE } from "./messages-listing";
import { PLACE_NAMES_NE, VILLA_NAMES_NE } from "./names-ne";
import { NEPALI_MONTHS, NEPALI_WEEKDAYS, startOfNepaliMonth, toNepaliDate } from "./nepali-calendar";

const SERVER_ANSWERS_NE: Record<string, string> = { ...SERVER_MESSAGES_NE, ...HOST_SERVER_MESSAGES_NE, ...LISTING_SERVER_MESSAGES_NE };
const NEPALI_DIGITS = "०१२३४५६७८९";
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG_EN = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

export interface CalendarMonth {
  title: string;
  /** Empty cells before the first day; weeks start on Sunday. */
  lead: number;
  days: { day: string; label: string }[];
}

/** Everything a page needs to show words, numbers and dates in one language. */
export function createI18n(lang: Lang) {
  const nepali = lang === "ne";
  const digits = (text: string) => (nepali ? text.replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]) : text);

  const number = (value: number, options?: Intl.NumberFormatOptions) =>
    digits(value.toLocaleString(nepali ? "en-IN" : "en-US", options));

  /** 150000 becomes "150K" or "१.५ लाख". */
  const shortNumber = (value: number) => {
    if (!nepali) return number(value, { notation: "compact", maximumFractionDigits: 1 });
    const [size, word] = value >= 100_000 ? [100_000, " लाख"] : value >= 1_000 ? [1_000, " हजार"] : [1, ""];
    return `${number(value / size, { maximumFractionDigits: 1 })}${word}`;
  };

  const t = (key: MessageKey, values: Record<string, string | number> = {}) =>
    MESSAGES[key][nepali ? 1 : 0].replace(/\{(\w+)\}/g, (whole, name: string) => {
      const value = values[name];
      if (value === undefined) return whole;
      return typeof value === "number" ? number(value) : value;
    });

  const plural = (one: MessageKey, many: MessageKey, n: number) => t(n === 1 ? one : many, { n });

  const money = (amount: number, approximate = false) =>
    `${approximate ? "≈ " : ""}${nepali ? "रु" : "NPR"} ${number(amount)}`;

  const place = (name: string) =>
    nepali ? name.split(", ").map((part) => PLACE_NAMES_NE[part] ?? part).join(", ") : name;

  /** The parts of a day: "Fri", "8" and "Jan", or "शुक्र", "२४" and "पुस". */
  const dayParts = (day: string) => {
    const bs = nepali ? toNepaliDate(day) : null;
    if (bs) return { weekday: NEPALI_WEEKDAYS[weekday(day)], number: digits(String(bs.day)), month: NEPALI_MONTHS[bs.month], bs: true };
    const month = toUtc(day).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }).slice(0, 3);
    return { weekday: WEEKDAYS_EN[weekday(day)], number: String(toUtc(day).getUTCDate()), month, bs: false };
  };

  /** "Fri, 8 Jan" or "शुक्र, पुस २४". */
  const date = (day: string) => {
    const parts = dayParts(day);
    return `${parts.weekday}, ${parts.bs ? `${parts.month} ${parts.number}` : `${parts.number} ${parts.month}`}`;
  };

  /** "14:30" becomes "2:30 PM" or "दिउँसो २:३० बजे". */
  const time = (value: string) => {
    const [hour, minute = "00"] = value.split(":");
    const h = Number(hour);
    const clock = `${((h + 11) % 12) + 1}${minute === "00" ? "" : `:${minute}`}`;
    if (!nepali) return `${clock} ${h < 12 ? "AM" : "PM"}`;
    const part = h < 4 ? "राति" : h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 20 ? "साँझ" : "राति";
    return `${part} ${digits(clock)} बजे`;
  };

  /** Both days of a stay. */
  const dates = (from: string, to: string) => t("bk.dates", { from: date(from), to: date(to) });

  /** A moment such as "2026-12-26T16:22:00Z", as day and time in Nepal. */
  const moment = (iso: string) => {
    const at = new Date(iso);
    const clock = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kathmandu" });
    return t("bk.moment", { date: date(todayInNepal(at)), time: time(clock) });
  };

  /** [0,1,2,3,4] becomes "Sun–Thu". */
  const weekdays = (days: number[]) => {
    const names = nepali ? NEPALI_WEEKDAYS : WEEKDAYS_EN;
    const sorted = [...days].sort((a, b) => a - b);
    const inARow = sorted.length > 2 && sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
    if (inARow) return `${names[sorted[0]]}–${names[sorted[sorted.length - 1]]}`;
    if (sorted.length === 1 && !nepali) return WEEKDAYS_LONG_EN[sorted[0]];
    return sorted.map((d) => names[d]).join(", ");
  };

  /** The calendar page `offset` months after today's: a Nepali month in Nepali. */
  const calendarMonth = (today: string, offset: number): CalendarMonth => {
    const start = nepali ? startOfNepaliMonth(today, offset) : null;
    const bs = start ? toNepaliDate(start) : null;
    if (start && bs) {
      return {
        title: `${NEPALI_MONTHS[bs.month]} ${digits(String(bs.year))}`,
        lead: weekday(start),
        days: Array.from({ length: bs.monthLength }, (_, i) => ({ day: addDays(start, i), label: digits(String(i + 1)) })),
      };
    }
    const first = toUtc(today);
    const year = first.getUTCFullYear();
    const month = first.getUTCMonth() + offset;
    const from = toDay(new Date(Date.UTC(year, month, 1)));
    const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return {
      title: toUtc(from).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }),
      lead: weekday(from),
      days: Array.from({ length }, (_, i) => ({ day: addDays(from, i), label: digits(String(i + 1)) })),
    };
  };

  return {
    lang,
    t,
    plural,
    number,
    shortNumber,
    money,
    place,
    date,
    dates,
    dayParts,
    time,
    moment,
    weekdays,
    calendarMonth,
    weekdayNames: nepali ? NEPALI_WEEKDAYS : WEEKDAYS_EN,
    /** An answer from the server, which only speaks English. */
    server: (message: string) => (nepali ? SERVER_ANSWERS_NE[message] ?? message : message),
    villa: (name: string) => (nepali ? VILLA_NAMES_NE[name] ?? name : name),
  };
}

export type I18n = ReturnType<typeof createI18n>;
