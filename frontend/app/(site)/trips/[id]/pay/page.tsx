import { redirect } from "next/navigation";
import BookingHead from "@/components/booking/BookingHead";
import CancelBooking from "@/components/booking/CancelBooking";
import PayButton from "@/components/booking/PayButton";
import RefundRule from "@/components/booking/RefundRule";
import Icon, { IconName } from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import { dayOf } from "@/lib/api/bookings-api";
import { fetchBooking } from "@/lib/api/bookings-server";
import { todayInNepal } from "@/lib/dates";
import type { MessageKey } from "@/lib/i18n/messages";
import { getI18n } from "@/lib/i18n/server";
import { canCancel, paysAtVilla, refundUntil } from "@/lib/trips";
import { guestCount } from "@/lib/villas";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ note?: string }>;
}

const WAYS: [IconName, MessageKey, MessageKey][] = [
  ["wallet", "pay.wallet", "pay.walletText"],
  ["bank", "pay.bank", "pay.bankText"],
  ["card", "pay.card", "pay.cardText"],
  ["transfer", "pay.ips", "pay.ipsText"],
];

export default async function PayPage({ params, searchParams }: Props) {
  const [{ id }, { note }] = await Promise.all([params, searchParams]);
  const booking = await fetchBooking(id, `/trips/${id}/pay`);
  if (booking.amountDue === 0 || paysAtVilla(booking)) redirect(`/trips/${id}`);

  const i18n = await getI18n();
  const { t, money } = i18n;
  const today = todayInNepal();
  const until = refundUntil(booking);
  const due = money(booking.amountDue);
  const first = booking.amountPaid === 0;
  const later = booking.totalPrice - booking.amountPaid - booking.amountDue;
  const nights = i18n.plural("count.night", "count.nights", booking.nights);
  const dates = i18n.dates(dayOf(booking.checkIn), dayOf(booking.checkOut));
  const guests = guestCount(booking.guests, i18n);
  const payBy = booking.request?.payBy;

  const title = !first ? "pay.titleRest" : later > 0 && Math.abs(later - booking.amountDue) <= 1 ? "pay.titleHalf" : "pay.title";
  const lead = !first
    ? until ? t("pay.leadRest", { dates, date: i18n.date(until) }) : dates
    : payBy ? t("pay.lead", { dates, guests, when: i18n.moment(payBy) }) : t("pay.leadPlain", { dates, guests });

  return (
    <>
      <BookingHead
        back={first ? undefined : { href: `/trips/${id}`, label: t("pay.back") }}
        done={first && booking.stage === "confirmed" ? t("pay.hostYes") : undefined}
        title={t(title)}
        lead={lead}
        step={first ? 2 : undefined}
      />
      <div className="vk-bk vk-bk-pay">
        <div className="vk-bk-main">
          {(note === "left" || note === "failed") && (
            <div className="vk-bk-note" role="status">
              <b>{t(note === "left" ? "pay.left" : "pay.failed")}</b>
              <p>{t(note === "left" ? "pay.leftText" : "pay.failedText", { amount: due })}</p>
            </div>
          )}

          <section className="vk-bk-card">
            <h2>{t("pay.khalti")}</h2>
            <p className="vk-bk-text">{t("pay.ways")}</p>
            <ul className="vk-ways">
              {WAYS.map(([icon, name, detail]) => (
                <li key={name}>
                  <i><Icon name={icon} size={20} /></i>
                  <div>
                    <b>{t(name)}</b>
                    <span>{t(detail)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="vk-note vk-ways-note">{t("pay.foreign")}</p>
          </section>

          <section className="vk-bk-card">
            <h2>{t("pay.what")}</h2>
            <ol className="vk-timeline vk-timeline-numbers">
              {[
                [t("pay.what1"), t("pay.what1Text", { amount: due })],
                [t("pay.what2"), t("pay.what2Text")],
                [t("pay.what3"), t(first ? "pay.what3Text" : "pay.what3Rest")],
              ].map(([step, text], i) => (
                <li key={step}>
                  <i>{i18n.number(i + 1)}</i>
                  <div><b>{step}</b><span>{text}</span></div>
                </li>
              ))}
            </ol>
          </section>

          <section className="vk-bk-card">
            <h2>{t("refund.title")}</h2>
            <RefundRule refundUntil={until} today={today} booked={!first} />
            {first && canCancel(booking, today) && <CancelBooking id={id} paid={0} refund={0} request={Boolean(booking.request)} />}
          </section>
        </div>

        <aside className="vk-bk-side">
          <div className="vk-bk-card vk-bk-raised">
            <div className="vk-pay-villa">
              <div><Photo src={booking.image} alt="" sizes="90px" /></div>
              <p>
                <b>{i18n.villa(booking.villaName)}</b>
                <span>{i18n.place(booking.location.replace(/,\s*Nepal$/i, ""))}</span>
              </p>
            </div>
            <p className="vk-pay-due">
              <span>{t("pay.dueNow")}</span>
              <b>{due}</b>
            </p>
            <dl className="vk-sum">
              {!first && (
                <div>
                  <dt>{t("pay.already")}</dt>
                  <dd>{money(booking.amountPaid)}</dd>
                </div>
              )}
              {later > 0 && (
                <div>
                  <dt>{until ? t("pay.dueBy", { date: i18n.date(until) }) : t("villa.payLater")}</dt>
                  <dd>{money(later)}</dd>
                </div>
              )}
              <div className="vk-sum-total">
                <dt>{t("pay.totalFor", { nights })}</dt>
                <dd>{money(booking.totalPrice)}</dd>
              </div>
            </dl>
            <PayButton bookingId={id} />
            <p className="vk-bk-under">{t("pay.next")}</p>
            <p className="vk-bk-small">{t(!first ? "pay.afterRest" : later > 0 ? "pay.remind" : "pay.fullPrice")}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
