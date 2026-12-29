import Link from "next/link";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import { Booking, dayOf } from "@/lib/api/bookings-api";
import { countNights } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import { paysAtVilla, refundUntil, waitsForPayment } from "@/lib/trips";
import { guestCount } from "@/lib/villas";

/** The trip that matters most now: one to pay for, or the next one. */
export default async function NextTrip({ booking, place, today }: { booking: Booking; place: string; today: string }) {
  const i18n = await getI18n();
  const { t, money } = i18n;
  const toPay = waitsForPayment(booking);
  const days = countNights(today, dayOf(booking.checkIn));
  const title =
    days <= 0 ? t("trips.now", { place }) : days === 1 ? t("trips.tomorrow", { place }) : t("trips.inDays", { place, n: days });
  const due = refundUntil(booking);

  return (
    <article className="vk-next">
      <div className="vk-next-photo">
        <Photo src={booking.image} alt="" sizes="(max-width: 960px) 100vw, 700px" priority />
      </div>
      <div className="vk-next-text">
        <p className="vk-bk-done">
          <Icon name={toPay ? "wallet" : "tick"} size={18} />
          {t(toPay ? "trips.payNow" : "bk.step.booked")}
        </p>
        <h2>{title}</h2>
        <p className="vk-bk-text">{i18n.villa(booking.villaName)}</p>
        <dl className="vk-next-facts">
          <div>
            <dt>{i18n.dates(dayOf(booking.checkIn), dayOf(booking.checkOut))}</dt>
            <dd>{i18n.plural("count.night", "count.nights", booking.nights)}</dd>
          </div>
          <div>
            <dt>{guestCount(booking.guests, i18n)}</dt>
            <dd>{t("bk.whole")}</dd>
          </div>
        </dl>
        <p className="vk-bk-box">
          <b>
            {paysAtVilla(booking)
              ? money(booking.totalPrice)
              : booking.amountDue > 0
                ? t("trips.leftToPay", { amount: money(booking.amountDue) })
                : t("trips.paidInFull")}
          </b>
          <span>
            {paysAtVilla(booking)
              ? t("trips.atVilla")
              : booking.amountDue === 0
                ? money(booking.amountPaid)
                : toPay
                  ? booking.request?.payBy && t("sent.by", { when: i18n.moment(booking.request.payBy) })
                  : due && t("review.by", { date: i18n.date(due) })}
          </span>
        </p>
        <div className="vk-next-actions">
          {booking.amountDue > 0 && !paysAtVilla(booking) && (
            <Link className="vk-pill vk-pill-red" href={`/trips/${booking._id}/pay`}>
              {t("trip.pay", { amount: money(booking.amountDue) })}
              <Icon name="arrow" size={18} strokeWidth={1.8} />
            </Link>
          )}
          {!toPay && <Link className="vk-pill vk-pill-line" href={`/trips/${booking._id}`}>{t("trips.see")}</Link>}
        </div>
      </div>
    </article>
  );
}
