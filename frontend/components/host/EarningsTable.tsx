"use client";

import Link from "next/link";
import { useState } from "react";
import { dayOf } from "@/lib/api/bookings-api";
import { Earning, sortEarnings, sumOf } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

interface Props {
  earnings: Earning[];
  /** Only when there are several. */
  villas?: Record<string, string>;
  today: string;
}

const FILTERS = [
  ["coming", "earn.coming"],
  ["finished", "earn.finishedShort"],
] as const;

export default function EarningsTable({ earnings, villas, today }: Props) {
  const i18n = useI18n();
  const { t, money, number } = i18n;
  const sorted = sortEarnings(earnings, today);
  const [filter, setFilter] = useState<"coming" | "finished">(sorted.coming.length > 0 ? "coming" : "finished");
  const shown = sorted[filter];

  return (
    <section className="vk-bk-card vk-today-wide">
      <div className="vk-host-row">
        <h2>{t("earn.stays")}</h2>
        <div className="vk-earn-filter" role="group" aria-label={t("earn.stays")}>
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {t(label)} <span>{number(sorted[key].length)}</span>
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="vk-bk-text">{t("earn.noneIn")}</p>
      ) : (
        <table className="vk-earn-table">
          <thead>
            <tr>
              <th scope="col">{t("earn.guest")}</th>
              <th scope="col">{t("earn.dates")}</th>
              <th scope="col">{t("earn.pays")}</th>
              <th scope="col">{t("earn.fee")}</th>
              <th scope="col">{t("host.youGet")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e._id}>
                <th scope="row">
                  <Link href={`/host/requests/${e._id}`}>{e.guestName}</Link>
                  {villas && <small>{i18n.villa(villas[e.villaId])}</small>}
                </th>
                <td data-label={t("earn.dates")}>
                  <span>{i18n.dates(dayOf(e.checkIn), dayOf(e.checkOut))}</span>
                  {e.cancelled && <small>{t("earn.cancelled")}</small>}
                </td>
                <td data-label={t("earn.pays")}>
                  <span>{money(e.total)}</span>
                  {e.paysAtVilla ? <small>{t("earn.atVilla")}</small> : e.paid < e.total && <small>{t("earn.paid", { amount: money(e.paid) })}</small>}
                </td>
                <td data-label={t("earn.fee")}>−{money(e.fee)}</td>
                <td data-label={t("host.youGet")}><b>{money(e.net)}</b></td>
              </tr>
            ))}
          </tbody>
          {shown.length > 1 && (
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>{t("book.total")}</th>
                <td data-label={t("earn.pays")}>{money(sumOf(shown, "total"))}</td>
                <td data-label={t("earn.fee")}>−{money(sumOf(shown, "fee"))}</td>
                <td data-label={t("host.youGet")}><b>{money(sumOf(shown, "net"))}</b></td>
              </tr>
            </tfoot>
          )}
        </table>
      )}
      <p className="vk-note vk-earn-note">{t("earn.note")}</p>
    </section>
  );
}
