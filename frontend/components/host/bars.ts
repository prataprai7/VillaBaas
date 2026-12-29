import type { CSSProperties } from "react";
import type { Bar, PlacedBar } from "@/lib/host";
import type { I18n } from "@/lib/i18n/create-i18n";

const LABELS = { asked: "cal.barAsked", held: "cal.barHeld", booked: "cal.barBooked" } as const;

/** A bar in words, for people who don't see where it starts and ends. */
export const barLabel = (bar: Bar, { t, dates }: I18n) =>
  bar.kind === "blocked" ? t("cal.isBlocked") : t(LABELS[bar.kind], { name: bar.name, dates: dates(bar.from, bar.to) });

/** Where a bar sits in a row of `count` days. */
export const barStyle = (bar: PlacedBar, count: number) =>
  ({
    left: `${(bar.start / count) * 100}%`,
    width: `${((bar.end - bar.start) / count) * 100}%`,
    "--line-no": bar.line,
  }) as CSSProperties;

const ROOM_FOR_A_NAME = 0.75; // of a day

/** No name in a bar that is too short to read it. The label has it. */
export const shownName = (bar: PlacedBar) => (bar.end - bar.start < ROOM_FOR_A_NAME ? "" : bar.name);
