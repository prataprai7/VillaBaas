import Link from "next/link";
import type { ReactNode } from "react";
import BookingHead from "@/components/booking/BookingHead";
import KeepFresh from "@/components/booking/KeepFresh";
import NextTrip from "@/components/booking/NextTrip";
import TripRow from "@/components/booking/TripRow";
import type { Booking } from "@/lib/api/bookings-api";
import { fetchMyBookings } from "@/lib/api/bookings-server";
import { fetchVillas } from "@/lib/api/villas-server";
import { todayInNepal } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import { closedLabel, hrefOfVilla, paysAtVilla, sortTrips } from "@/lib/trips";
import { placeName, summarize } from "@/lib/villas";

export default async function TripsPage() {
  const [bookings, villas, i18n] = await Promise.all([fetchMyBookings("/trips"), fetchVillas(), getI18n()]);
  const { t, money } = i18n;
  const trips = sortTrips(bookings);

  if (bookings.length === 0) {
    return (
      <section className="vk-message">
        <h1>{t("trips.none")}</h1>
        <p>{t("trips.noneText")}</p>
        <Link className="vk-pill vk-pill-red" href="/villas">{t("common.findVilla")}</Link>
      </section>
    );
  }

  const placeOf = (booking: Booking) => {
    const villa = villas?.find((v) => v._id === booking.villaId);
    const place = villa && summarize(villa).place;
    return i18n.place(place ? placeName(place) : booking.location.split(",")[0]);
  };
  const lead = trips.toPay[0] ?? trips.coming[0];

  const see = (booking: Booking, label: string) => (
    <Link className="vk-pill vk-pill-line" href={`/trips/${booking._id}`}>{label}</Link>
  );
  const again = (booking: Booking) => (
    <Link className="vk-pill vk-pill-line" href={hrefOfVilla(booking)}>{t("trips.again")}</Link>
  );
  const row = (booking: Booking, note: string, action: ReactNode) => (
    <TripRow key={booking._id} booking={booking} note={note} action={action} />
  );

  const sections = [
    {
      title: t("trips.topay"),
      rows: trips.toPay.filter((b) => b !== lead).map((b) =>
        row(
          b,
          b.request?.payBy ? t("trips.payByWhen", { when: i18n.moment(b.request.payBy) }) : t("trips.leftToPay", { amount: money(b.amountDue) }),
          <Link className="vk-pill vk-pill-red" href={`/trips/${b._id}/pay`}>{t("trip.pay", { amount: money(b.amountDue) })}</Link>
        )
      ),
    },
    {
      title: t("trips.waiting"),
      rows: trips.waiting.map((b) =>
        row(b, b.request ? t("trips.answerBy", { when: i18n.moment(b.request.answerBy) }) : "", see(b, t("trips.seeRequest")))
      ),
    },
    {
      title: t("trips.coming"),
      rows: trips.coming.filter((b) => b !== lead).map((b) =>
        row(
          b,
          paysAtVilla(b) ? t("trips.atVilla") : b.amountDue > 0 ? t("trips.leftToPay", { amount: money(b.amountDue) }) : t("trips.paidInFull"),
          see(b, t("trips.see"))
        )
      ),
    },
    { title: t("trips.past"), rows: trips.past.map((b) => row(b, t("trip.paid", { amount: money(b.amountPaid) }), again(b))) },
    {
      title: t("trips.closed"),
      rows: trips.closed.map((b) =>
        row(
          b,
          b.refund ? t(b.refund.sentAt ? "trips.refundSent" : "trips.refundDue", { amount: money(b.refund.amount) }) : t(closedLabel(b)),
          again(b)
        )
      ),
    },
  ].filter((section) => section.rows.length > 0);

  return (
    <>
      {(trips.waiting.length > 0 || trips.toPay.length > 0) && <KeepFresh />}
      <BookingHead title={t("nav.trips")} lead={t("trips.lead")} />
      <div className="vk-trips">
        {lead && <NextTrip booking={lead} place={placeOf(lead)} today={todayInNepal()} />}
        {sections.map(({ title, rows }) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul className="vk-trip-rows">{rows}</ul>
          </section>
        ))}
      </div>
    </>
  );
}
