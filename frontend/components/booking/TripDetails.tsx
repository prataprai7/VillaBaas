import Link from "next/link";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import VillaMap from "@/components/villa/VillaMap";
import { Booking, dayOf } from "@/lib/api/bookings-api";
import type { Villa } from "@/lib/api/villas-api";
import { addDays, todayInNepal } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import { telHref } from "@/lib/phone";
import { canCancel, paysAtVilla, refundToday, refundUntil } from "@/lib/trips";
import { guestCount, placeName, summarize } from "@/lib/villas";
import BookingHead from "./BookingHead";
import CancelBooking from "./CancelBooking";
import RefundRule from "./RefundRule";
import Timeline, { Moment } from "./Timeline";

interface Props {
  booking: Booking;
  /** Null when the villa is no longer on the site. */
  villa: Villa | null;
  photo: string;
  justBooked: boolean;
}

function calendarUrl(booking: Booking, name: string, address: string) {
  const plain = (day: string) => day.replaceAll("-", "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: name,
    dates: `${plain(dayOf(booking.checkIn))}/${plain(addDays(dayOf(booking.checkOut), 1))}`,
    location: address,
    details: booking.code ?? "",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** A villa that is booked: how to get there, who to call, and what is left to pay. */
export default async function TripDetails({ booking, villa, photo, justBooked }: Props) {
  const i18n = await getI18n();
  const { t, money, date } = i18n;
  const today = todayInNepal();
  const summary = villa && summarize(villa);
  const name = i18n.villa(booking.villaName);
  // The host gives the exact one to guests who booked.
  const address = booking.host?.address || villa?.address || booking.location;
  const checkIn = dayOf(booking.checkIn);
  const checkOut = dayOf(booking.checkOut);
  const until = refundUntil(booking);
  const rest = booking.totalPrice - booking.amountPaid;
  const coming = booking.stage !== "completed";
  const place = i18n.place(summary?.place ? placeName(summary.place) : booking.location.split(",")[0]);

  const payments: Moment[] = booking.payments.map((payment) => ({
    state: "done",
    title: t("trip.paid", { amount: money(payment.amount) }),
    text: t("trip.paidOn", { date: date(todayInNepal(new Date(payment.paidAt))) }),
  }));
  if (payments.length === 0 && booking.amountPaid > 0) {
    payments.push({ state: "done", title: t("trip.paid", { amount: money(booking.amountPaid) }) });
  }
  if (rest > 0) {
    payments.push({
      state: "now",
      title: t("trip.toPay", { amount: money(rest) }),
      text: paysAtVilla(booking) ? t("trips.atVilla") : until && t("trip.payBy", { date: date(until) }),
    });
  }

  const code = booking.code && (
    <p className="vk-bk-code">
      <b>{booking.code}</b>
      <span>{t("trip.code")}</span>
    </p>
  );

  return (
    <>
      {justBooked ? (
        <section className="vk-booked">
          <div className="vk-booked-photo">
            <Photo src={photo} alt="" sizes="100vw" priority />
          </div>
          <div className="vk-booked-card">
            <div>
              <p className="vk-bk-done" role="status">
                <Icon name="tick" size={18} />
                {t("trip.confirmed")}
              </p>
              <h1>{t("trip.going", { place })}</h1>
            </div>
            {code}
          </div>
        </section>
      ) : (
        <BookingHead
          back={{ href: "/trips", label: t("nav.trips") }}
          title={name}
          lead={`${i18n.dates(checkIn, checkOut)}, ${guestCount(booking.guests, i18n)}`}
          side={code}
        />
      )}

      <div className={`vk-bk${justBooked ? " vk-bk-below" : ""}`}>
        <div className="vk-bk-main">
          <section className="vk-bk-card vk-trip-when">
            {!justBooked && (
              <div className="vk-trip-cover">
                <Photo src={photo} alt="" sizes="(max-width: 1080px) 100vw, 860px" priority />
              </div>
            )}
            {justBooked && <h2>{name}</h2>}
            <dl>
              <div>
                <dt>{date(checkIn)}</dt>
                <dd>{villa?.checkIn ? t("trip.checkInFrom", { time: i18n.time(villa.checkIn) }) : t("search.checkIn")}</dd>
              </div>
              <div>
                <dt>{date(checkOut)}</dt>
                <dd>{villa?.checkOut ? t("trip.checkOutBy", { time: i18n.time(villa.checkOut) }) : t("search.checkOut")}</dd>
              </div>
              <div>
                <dt>{guestCount(booking.guests, i18n)}</dt>
                <dd>{t("bk.whole")}</dd>
              </div>
            </dl>
          </section>

          {coming && booking.host && (
            <section className="vk-bk-card">
              <h2>{t("trip.host")}</h2>
              <div className="vk-trip-host">
                <i><Icon name="phone" size={20} /></i>
                <p>
                  <b>{booking.host.name}</b>
                  <span>{t(`trip.arrive.${booking.request?.arrival ?? "unknown"}`)}</span>
                </p>
                <a className="vk-pill vk-pill-green" href={telHref(booking.host.phone)}>
                  {t("trip.call", { phone: booking.host.phone })}
                </a>
              </div>
            </section>
          )}

          {coming && (
            <section className="vk-bk-card">
              <h2>{t("trip.getting")}</h2>
              {summary && <VillaMap {...summary} />}
              <div className="vk-trip-way">
                <p>
                  <b>{i18n.place(address)}</b>
                  {villa?.road && <span>{i18n.content(villa.road)}</span>}
                  {villa?.parking && <span>{i18n.content(villa.parking)}</span>}
                </p>
                <a
                  className="vk-pill vk-pill-green"
                  href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${booking.villaName}, ${address}` })}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("trip.directions")}
                  <Icon name="arrow" size={18} strokeWidth={1.8} />
                </a>
              </div>
            </section>
          )}

          {coming && villa && villa.houseRules.length > 0 && (
            <section className="vk-bk-card">
              <h2>{t("trip.before")}</h2>
              <ul className="vk-bk-list">{villa.houseRules.map((rule) => <li key={rule}>{i18n.content(rule)}</li>)}</ul>
            </section>
          )}

          {coming && (until || canCancel(booking, today)) && (
            <section className="vk-bk-card">
              <h2>{t("refund.title")}</h2>
              {until && <RefundRule refundUntil={until} today={today} booked />}
              {canCancel(booking, today) && (
                <CancelBooking id={booking._id} paid={booking.amountPaid} refund={refundToday(booking, today)} />
              )}
            </section>
          )}
        </div>

        <aside className="vk-bk-side">
          <div className="vk-bk-card vk-bk-raised">
            <h2>{t("trip.payment")}</h2>
            <Timeline moments={payments} />
            <dl className="vk-sum">
              <div className="vk-sum-total">
                <dt>{t("book.total")}</dt>
                <dd>{money(booking.totalPrice)}</dd>
              </div>
            </dl>
            <div className="vk-bk-buttons">
              {booking.amountDue > 0 && !paysAtVilla(booking) && (
                <Link className="vk-pill vk-pill-red vk-bk-go" href={`/trips/${booking._id}/pay`}>
                  {t("trip.pay", { amount: money(booking.amountDue) })}
                  <Icon name="arrow" size={18} strokeWidth={1.8} />
                </Link>
              )}
              {coming && (
                <a className="vk-pill vk-pill-line" href={calendarUrl(booking, name, address)} target="_blank" rel="noreferrer">
                  <Icon name="calendar" size={20} />
                  {t("trip.calendar")}
                </a>
              )}
              {justBooked && <Link className="vk-pill vk-pill-line" href="/trips">{t("trip.all")}</Link>}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
