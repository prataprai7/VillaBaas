"use client";

import Link from "next/link";
import { CSSProperties, useMemo, useState } from "react";
import Icon from "@/components/site/Icon";
import { addDays, listNights } from "@/lib/dates";
import { Bar, HostVilla, placeBars } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { usualNightPrice } from "@/lib/pricing";
import { barLabel, barStyle, shownName } from "./bars";
import NightsPanel from "./NightsPanel";
import UsualPricesForm from "./UsualPricesForm";

const MONTHS_AHEAD = 12;
const LAST_DAYS = 7;
const LEGEND = ["booked", "held", "asked", "blocked"] as const;

interface Props {
  villa: HostVilla;
  bars: Bar[];
  feePercent: number;
  today: string;
  /** Nights that are chosen when the page opens, up to and not including `to`. */
  initial?: { from: string; to: string };
}

export default function HostCalendar({ villa, bars, feePercent, today, initial }: Props) {
  const i18n = useI18n();
  const { t, number, money, date } = i18n;

  // First and last night. They are the same until a second one is chosen.
  const [chosen, setChosen] = useState(initial && { from: initial.from, to: addDays(initial.to, -1) });
  const [offset, setOffset] = useState(() => {
    // In the last days of a month, what matters is in the next one.
    if (!initial) return i18n.calendarMonth(today, 0).days.filter(({ day }) => day >= today).length > LAST_DAYS ? 0 : 1;
    const at = Array.from({ length: MONTHS_AHEAD }, (_, i) => i).find((i) => i18n.calendarMonth(today, i).days.some(({ day }) => day === initial.from));
    return at ?? 0;
  });
  const [saved, setSaved] = useState(false);

  const facts = useMemo(
    () => ({
      held: new Set(villa.held),
      blocked: new Map(villa.blocked.map(({ night, reason }) => [night, reason])),
      own: new Map(villa.nightPrices.map(({ night, price }) => [night, price])),
    }),
    [villa]
  );
  const priceOf = (night: string) => facts.own.get(night) ?? usualNightPrice(villa, night);
  const nights = chosen ? listNights(chosen.from, addDays(chosen.to, 1)).filter((night) => !facts.held.has(night)) : [];

  const month = i18n.calendarMonth(today, offset);
  const first = addDays(month.days[0].day, -month.lead);
  const inMonth = new Set(month.days.map(({ day }) => day));
  const weeks = Array.from({ length: Math.ceil((month.lead + month.days.length) / 7) }, (_, i) => addDays(first, i * 7));

  function press(night: string) {
    setSaved(false);
    const isOne = chosen && chosen.from === chosen.to && chosen.from !== night;
    if (!isOne) setChosen({ from: night, to: night });
    else setChosen(night < chosen.from ? { from: night, to: chosen.from } : { from: chosen.from, to: night });
  }

  const title = chosen && (chosen.from === chosen.to ? date(chosen.from) : i18n.dates(chosen.from, chosen.to));

  return (
    <div className="vk-bk">
      <section className="vk-bk-card vk-cal" aria-label={month.title}>
        <div className="vk-host-row">
          <h2 aria-live="polite">{month.title}</h2>
          <div className="vk-cal-turn">
            <button type="button" className="vk-round" aria-label={t("calendar.earlier")} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>
              <Icon name="left" />
            </button>
            <button type="button" className="vk-round" aria-label={t("calendar.later")} disabled={offset >= MONTHS_AHEAD - 1} onClick={() => setOffset(offset + 1)}>
              <Icon name="right" />
            </button>
          </div>
        </div>
        <div className="vk-cal-names" aria-hidden="true">
          {i18n.weekdayNames.map((name) => <span key={name}>{name}</span>)}
        </div>
        <div key={offset} className="vk-cal-weeks">
          {weeks.map((week) => {
            const placed = placeBars(bars, week, 7);
            const lines = Math.max(1, ...placed.map((bar) => bar.line + 1));
            return (
              <div key={week} className="vk-cal-week" style={{ "--lines": lines } as CSSProperties}>
                {Array.from({ length: 7 }, (_, i) => {
                  const night = addDays(week, i);
                  const label = i18n.dayParts(night).number;
                  if (!inMonth.has(night)) return <span key={night} className="vk-cal-day vk-cal-out" aria-hidden="true"><b>{label}</b></span>;

                  const isPast = night < today;
                  const isHeld = facts.held.has(night);
                  const isBlocked = facts.blocked.has(night);
                  const isChosen = nights.includes(night);
                  const price = priceOf(night);
                  // A stay's bar covers its nights. Without one, say what holds the night.
                  const hasBar = placed.some((bar) => bar.kind !== "asked" && bar.from <= night && night < bar.to);
                  const state = [isBlocked && " vk-cal-blocked", facts.own.has(night) && !isBlocked && " vk-cal-own", night === today && " vk-cal-today"];
                  const spoken = [
                    date(night),
                    isPast ? t("calendar.past") : isHeld ? t("cal.isHeld") : isBlocked ? t("cal.isBlocked") : price ? money(price) : t("cal.noPrice"),
                  ];
                  return (
                    <button
                      key={night}
                      type="button"
                      className={`vk-cal-day${state.filter(Boolean).join("")}`}
                      disabled={isPast || isHeld}
                      aria-pressed={isChosen}
                      aria-label={spoken.join(", ")}
                      data-night={night}
                      onClick={() => press(night)}
                    >
                      <b>{label}</b>
                      {isPast ? null : isHeld ? (
                        !hasBar && <small>{t("cal.isHeld")}</small>
                      ) : isBlocked ? (
                        <small>{t("cal.isBlocked")}</small>
                      ) : price ? (
                        <small>
                          <span className="vk-cal-long">{number(price)}</span>
                          <span className="vk-cal-short">{number(price / 1000, { maximumFractionDigits: 1 })}</span>
                        </small>
                      ) : (
                        <small>–</small>
                      )}
                    </button>
                  );
                })}
                <div className="vk-bars">
                  {placed.map((bar) => (
                    <Link key={bar.id} className={`vk-bar vk-bar-${bar.kind}`} style={barStyle(bar, 7)} href={`/host/requests/${bar.id}`} aria-label={barLabel(bar, i18n)}>
                      <span>{shownName(bar)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <ul className="vk-cal-legend" aria-label={t("cal.legend")}>
          {LEGEND.map((kind) => <li key={kind}><i className={`vk-bar-${kind}`} />{t(`cal.${kind}`)}</li>)}
          {month.days.some(({ day }) => day >= today && !facts.held.has(day) && !priceOf(day)) && <li>{t("cal.gaps")}</li>}
          <li className="vk-cal-short">{t("cal.thousands")}</li>
        </ul>
      </section>

      <div className="vk-host-side">
        <section id="nights" className="vk-bk-card vk-bk-raised vk-nights">
          {chosen && nights.length > 0 ? (
            <NightsPanel
              key={`${chosen.from} ${chosen.to}`}
              title={title!}
              villa={villa}
              nights={nights}
              skipped={nights.length < listNights(chosen.from, addDays(chosen.to, 1)).length}
              blockedFor={nights.every((night) => facts.blocked.has(night)) ? facts.blocked.get(nights[0]) : undefined}
              prices={nights.map(priceOf)}
              hasOwn={nights.some((night) => facts.own.has(night))}
              feePercent={feePercent}
              onSaved={() => {
                setChosen(undefined);
                setSaved(true);
              }}
              onClear={() => setChosen(undefined)}
            />
          ) : (
            <>
              <h2>{t("cal.pick")}</h2>
              <p className="vk-bk-text">{t("cal.pickText")}</p>
            </>
          )}
          <p className="vk-saved" role="status">{saved && <><Icon name="tick" size={18} />{t("cal.saved")}</>}</p>
        </section>
        <UsualPricesForm villa={villa} />
      </div>

      {chosen && nights.length > 0 && (
        <div className="vk-nights-bar">
          <p>
            <b>{title}</b>
            <span>{i18n.plural("count.night", "count.nights", nights.length)}</span>
          </p>
          <a className="vk-pill vk-pill-red" href="#nights">{t("cal.change")}</a>
        </div>
      )}
    </div>
  );
}
