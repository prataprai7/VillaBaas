import type { Earning } from "./host";
import { sortEarnings, sumOf } from "./host";
import type { I18n } from "./i18n/create-i18n";
import { dayOf } from "./api/bookings-api";

const BEFORE = 5;
const AFTER = 3;
const MOST_AFTER = 6;

export interface EarnMonth {
  title: string;
  label: string;
  finished: number;
  coming: number;
  isNow: boolean;
}

/** The host's part by month of arrival, with Nepali months in Nepali. Stays far ahead make it a little longer. */
export function earningMonths(earnings: Earning[], today: string, i18n: I18n): EarnMonth[] {
  const { finished, coming } = sortEarnings(earnings, today);
  const months = Array.from({ length: BEFORE + MOST_AFTER + 1 }, (_, i) => {
    const offset = i - BEFORE;
    const { title, days } = i18n.calendarMonth(today, offset);
    const [from, to] = [days[0].day, days[days.length - 1].day];
    const sum = (list: Earning[]) => sumOf(list.filter((e) => dayOf(e.checkIn) >= from && dayOf(e.checkIn) <= to), "net");
    const name = title.split(" ")[0];
    return {
      offset,
      title,
      label: i18n.lang === "ne" ? name : name.slice(0, 3),
      finished: sum(finished),
      coming: sum(coming),
      isNow: offset === 0,
    };
  });
  const last = Math.max(AFTER, ...months.filter((m) => m.finished + m.coming > 0).map((m) => m.offset));
  return months.filter((m) => m.offset <= last).map(({ offset, ...month }) => month);
}

/** A round number at or above the highest bar, that divides well by 2. */
export function roundTop(highest: number): number {
  if (highest <= 0) return 0;
  const size = 10 ** Math.floor(Math.log10(highest));
  return [1, 2, 4, 6, 8, 10].map((n) => n * size).find((n) => n >= highest)!;
}
