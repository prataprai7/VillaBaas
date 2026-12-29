"use client";

import { useState } from "react";
import { EarnMonth, roundTop } from "@/lib/earnings-chart";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

const PLOT_PX = 240; // the months without their names, as in earnings.css

/** The host's part of each month: what is over below, what is still to come on top. The table under it has every number. */
export default function EarningsChart({ months }: { months: EarnMonth[] }) {
  const { t, money, shortNumber } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const top = roundTop(Math.max(...months.map((m) => m.finished + m.coming)));
  const highest = months.reduce((best, m, i) => (m.finished + m.coming > months[best].finished + months[best].coming ? i : best), 0);
  const share = (amount: number) => (top > 0 ? (amount / top) * PLOT_PX : 0);

  return (
    <figure className="vk-earn-chart">
      <figcaption>
        <h2>{t("earn.months")}</h2>
        <ul>
          <li><i className="vk-earn-finished" />{t("earn.finished")}</li>
          <li><i className="vk-earn-coming" />{t("earn.coming")}</li>
        </ul>
      </figcaption>
      <div className="vk-earn-plot" onPointerLeave={() => setOpen(null)}>
        <ol className="vk-earn-lines" aria-hidden="true">
          {[1, 0.5, 0].map((part) => <li key={part}><span>{shortNumber(top * part)}</span></li>)}
        </ol>
        <ol className="vk-earn-months">
          {months.map((month, i) => {
            const total = month.finished + month.coming;
            const words = t("earn.monthBoth", { month: month.title, finished: money(month.finished), coming: money(month.coming) });
            return (
              <li
                key={month.title}
                className={month.isNow ? "vk-earn-now" : undefined}
                tabIndex={0}
                role="img"
                aria-label={words}
                onPointerEnter={() => setOpen(i)}
                onClick={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                onBlur={() => setOpen(null)}
              >
                <div style={{ height: share(total) }}>
                  {i === highest && open === null && <b>{shortNumber(total)}</b>}
                  {month.coming > 0 && <i className="vk-earn-coming" style={{ flexGrow: month.coming }} />}
                  {month.finished > 0 && <i className="vk-earn-finished" style={{ flexGrow: month.finished }} />}
                  {open === i && (
                    <dl className={`vk-earn-tip${i < 2 ? " vk-earn-tip-left" : i > months.length - 3 ? " vk-earn-tip-right" : ""}`}>
                      <dt>{month.title}</dt>
                      <dd><i className="vk-earn-finished" />{t("earn.finishedShort")}<b>{money(month.finished)}</b></dd>
                      <dd><i className="vk-earn-coming" />{t("earn.coming")}<b>{money(month.coming)}</b></dd>
                    </dl>
                  )}
                </div>
                <span>{month.label}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
