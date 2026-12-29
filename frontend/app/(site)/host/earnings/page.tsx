import Link from "next/link";
import BookingHead from "@/components/booking/BookingHead";
import EarningsChart from "@/components/host/EarningsChart";
import EarningsTable from "@/components/host/EarningsTable";
import { dayOf } from "@/lib/api/bookings-api";
import { fetchEarnings, requireHost } from "@/lib/api/host-server";
import { todayInNepal } from "@/lib/dates";
import { earningMonths } from "@/lib/earnings-chart";
import { sortEarnings, sumOf } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { guestCount } from "@/lib/villas";

export default async function EarningsPage() {
  await requireHost("/host/earnings");
  const [{ earnings, villas, feePercent }, i18n] = await Promise.all([fetchEarnings(), getI18n()]);
  const { t, money, plural } = i18n;
  const today = todayInNepal();
  const { coming } = sortEarnings(earnings, today);
  // Somebody who is there now has arrived already.
  const next = coming.find((e) => dayOf(e.checkIn) >= today);
  const hasMany = villas.length > 1;

  return (
    <>
      <BookingHead title={t("host.earnings")} lead={t("earn.lead", { n: feePercent })} />
      <div className="vk-bk vk-today">
        {earnings.length === 0 ? (
          <section className="vk-bk-card vk-today-wide">
            <h2>{t("earn.none")}</h2>
            <p className="vk-bk-text">{t("earn.noneText")}</p>
            <Link className="vk-link" href="/host/requests">{t("today.seeAll")}</Link>
          </section>
        ) : (
          <>
            <section className="vk-bk-card">
              <EarningsChart months={earningMonths(earnings, today, i18n)} />
            </section>
            <section className="vk-bk-card">
              <h2>{t("earn.coming")}</h2>
              <p className="vk-pay-due vk-today-money">
                <b>{money(sumOf(coming, "net"))}</b>
                <span>{plural("earn.comingFromOne", "earn.comingFrom", coming.length)}</span>
              </p>
              {next ? (
                <div className="vk-earn-next">
                  <h3>{t("earn.next")}</h3>
                  <p>
                    <Link className="vk-link" href={`/host/requests/${next._id}`}>{next.guestName}</Link>
                    <span>{t("host.stayLine", { dates: i18n.dates(dayOf(next.checkIn), dayOf(next.checkOut)), guests: guestCount(next.guests, i18n) })}</span>
                  </p>
                  <dl className="vk-sum">
                    <div><dt>{t("earn.pays")}</dt><dd>{money(next.total)}</dd></div>
                    <div><dt>{t("req.fee", { n: feePercent })}</dt><dd>−{money(next.fee)}</dd></div>
                    <div className="vk-sum-total"><dt>{t("host.youGet")}</dt><dd>{money(next.net)}</dd></div>
                  </dl>
                </div>
              ) : (
                <p className="vk-bk-text">{t("earn.noNext")} {t("earn.nextText")}</p>
              )}
            </section>
            <EarningsTable
              earnings={earnings}
              villas={hasMany ? Object.fromEntries(villas.map((villa) => [villa._id, villa.name])) : undefined}
              today={today}
            />
          </>
        )}
      </div>
    </>
  );
}
