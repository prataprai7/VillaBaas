"use client";

import { useState } from "react";
import { addDays, countNights, todayInNepal, weekday } from "@/lib/dates";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import Icon from "./Icon";

const MONTHS_AHEAD = 12;
const LONGEST_STAY = 60;

export interface Stay {
  checkIn: string;
  checkOut: string;
}

interface Props {
  stay: Stay;
  onChange: (stay: Stay) => void;
  /** Nights that are already booked. */
  taken?: Set<string>;
  /** Price of a night, or null when we don't have one. */
  priceOf?: (night: string) => number | null;
}

/** Two months side by side, one on phones. The first press is the arrival, the second the departure. */
export default function StayCalendar({ stay, onChange, taken, priceOf }: Props) {
  const i18n = useI18n();
  const { t } = i18n;
  const today = todayInNepal();
  const [page, setPage] = useState(0);
  const [way, setWay] = useState<"back" | "on">();
  const { checkIn, checkOut } = stay;

  const isTaken = (day: string) => Boolean(taken?.has(day));
  const choosingEnd = Boolean(checkIn && !checkOut);

  // The first booked night after arrival is still a good day to leave.
  let lastCheckOut = "";
  if (choosingEnd) {
    lastCheckOut = addDays(checkIn, 1);
    while (!isTaken(lastCheckOut) && countNights(checkIn, lastCheckOut) < LONGEST_STAY) {
      lastCheckOut = addDays(lastCheckOut, 1);
    }
  }

  function turn(next: "back" | "on") {
    setWay(next);
    setPage(page + (next === "on" ? 1 : -1));
  }

  function press(day: string) {
    if (choosingEnd && day > checkIn && day <= lastCheckOut) onChange({ checkIn, checkOut: day });
    else if (!isTaken(day)) onChange({ checkIn: day, checkOut: "" });
  }

  const help = !checkIn
    ? t("calendar.arrive")
    : !checkOut
      ? t("calendar.leave")
      : t("calendar.stay", {
          nights: i18n.plural("count.night", "count.nights", countNights(checkIn, checkOut)),
          from: i18n.date(checkIn),
          to: i18n.date(checkOut),
        });

  return (
    <div className="vk-calendar">
      <p className="vk-calendar-help" aria-live="polite">{help}</p>
      <div className="vk-months" data-way={way}>
        <button type="button" className="vk-round vk-months-back" aria-label={t("calendar.earlier")} disabled={page === 0} onClick={() => turn("back")}>
          <Icon name="left" />
        </button>
        <button type="button" className="vk-round vk-months-on" aria-label={t("calendar.later")} disabled={page >= MONTHS_AHEAD - 1} onClick={() => turn("on")}>
          <Icon name="right" />
        </button>
        {[page, page + 1].map((offset) => {
          const month = i18n.calendarMonth(today, offset);
          return (
            <div key={offset} className="vk-month" role="group" aria-label={month.title}>
              <p className="vk-month-title">{month.title}</p>
              <div className="vk-weekdays" aria-hidden="true">
                {i18n.weekdayNames.map((name) => <span key={name}>{name}</span>)}
              </div>
              <div className="vk-days">
                {month.days.map(({ day, label }, index) => {
                  const past = day < today;
                  const booked = isTaken(day) && !past;
                  const canLeave = choosingEnd && day > checkIn && day <= lastCheckOut;
                  const disabled = past || (booked && !canLeave);
                  const isEnd = day === checkIn || day === checkOut;
                  const price = disabled || !priceOf ? null : priceOf(day);
                  const state = isEnd
                    ? " vk-day-end"
                    : checkOut && day > checkIn && day < checkOut
                      ? " vk-day-in"
                      : booked && !canLeave
                        ? " vk-day-booked"
                        : "";
                  const spoken = [
                    i18n.date(day),
                    past && t("calendar.past"),
                    booked && !canLeave && t("calendar.booked"),
                    price && i18n.money(price),
                    day === checkIn && t("search.checkIn"),
                    day === checkOut && t("search.checkOut"),
                  ];
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`vk-day${state}`}
                      style={index === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined}
                      disabled={disabled && !isEnd}
                      aria-pressed={isEnd}
                      aria-label={spoken.filter(Boolean).join(", ")}
                      data-day={day}
                      onClick={() => press(day)}
                    >
                      <span>{label}</span>
                      {priceOf && (
                        <small>
                          {price ? i18n.number(price / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : " "}
                        </small>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
