import Link from "next/link";
import { dayOf } from "@/lib/api/bookings-api";
import { HostBooking, isStaying } from "@/lib/host";
import type { I18n } from "@/lib/i18n/create-i18n";
import { telHref } from "@/lib/phone";
import { guestCount } from "@/lib/villas";

interface Props {
  booking: HostBooking;
  /** Only when the host has more than one villa. */
  villa?: string;
  today: string;
  i18n: I18n;
}

/** A guest who is there or on the way: who, when, how to reach them and what they paid. */
export default function GuestRow({ booking, villa, today, i18n }: Props) {
  const { t, money, dates, date, dayParts } = i18n;
  const from = dayOf(booking.checkIn);
  const parts = dayParts(from);
  const rest = booking.total - booking.paid;
  return (
    <li className="vk-guest">
      <p className="vk-guest-day" aria-hidden="true">
        <b>{parts.number}</b>
        {parts.month}
      </p>
      <div>
        <h3><Link href={`/host/requests/${booking._id}`}>{t("today.whoGuests", { name: booking.guestName, guests: guestCount(booking.guests, i18n) })}</Link></h3>
        <p>
          {isStaying(booking, today) && <b className="vk-guest-here">{t("today.here")}</b>}
          {dates(from, dayOf(booking.checkOut))}
        </p>
        {villa && <p>{villa}</p>}
        {booking.arrival && booking.arrival !== "unknown" && from >= today && <p>{t(`req.arrives.${booking.arrival}`)}</p>}
        {booking.phone && <a className="vk-guest-call" href={telHref(booking.phone)}>{t("today.call", { phone: booking.phone })}</a>}
        {booking.message && <p className="vk-guest-said">{t("host.quote", { text: booking.message })}</p>}
      </div>
      <p className="vk-guest-paid">
        <b>{booking.paysAtVilla ? t("trips.atVilla") : rest > 0 ? t("trip.paid", { amount: money(booking.paid) }) : t("trips.paidInFull")}</b>
        {booking.paysAtVilla || rest <= 0
          ? money(booking.total)
          : booking.refundUntil
            ? t("today.restBy", { date: date(dayOf(booking.refundUntil)) })
            : t("today.restDue", { amount: money(rest) })}
      </p>
    </li>
  );
}
