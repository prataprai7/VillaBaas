import Link from "next/link";
import { addDays } from "@/lib/dates";
import { Bar, placeBars } from "@/lib/host";
import type { I18n } from "@/lib/i18n/create-i18n";
import { barLabel, barStyle, shownName } from "./bars";

const DAYS = 14;

interface Props {
  first: string;
  today: string;
  bars: Bar[];
  label: string;
  i18n: I18n;
}

/** Two weeks in a row, with the stays drawn under the days. */
export default function DayStrip({ first, today, bars, label, i18n }: Props) {
  const placed = placeBars(bars, first, DAYS);
  const lines = Math.max(1, ...placed.map((bar) => bar.line + 1));
  return (
    <div className="vk-strip" role="group" aria-label={label} tabIndex={0}>
      <div>
        <ol aria-hidden="true">
          {Array.from({ length: DAYS }, (_, i) => {
            const day = addDays(first, i);
            const { number, weekday } = i18n.dayParts(day);
            return (
              <li key={day} className={day === today ? "vk-strip-today" : undefined}>
                <b>{number}</b>
                {weekday}
              </li>
            );
          })}
        </ol>
        <div className="vk-bars" style={{ "--lines": lines } as React.CSSProperties}>
          {placed.map((bar) =>
            bar.kind === "blocked" ? (
              <span key={bar.id} className="vk-bar vk-bar-blocked" style={barStyle(bar, DAYS)}>
                <span>{i18n.t("cal.isBlocked")}</span>
              </span>
            ) : (
              <Link key={bar.id} className={`vk-bar vk-bar-${bar.kind}`} style={barStyle(bar, DAYS)} href={`/host/requests/${bar.id}`} aria-label={barLabel(bar, i18n)}>
                <span>{shownName(bar)}</span>
              </Link>
            )
          )}
        </div>
      </div>
    </div>
  );
}
