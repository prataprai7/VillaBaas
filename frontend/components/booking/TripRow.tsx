import Link from "next/link";
import type { ReactNode } from "react";
import Photo from "@/components/site/Photo";
import { Booking, dayOf } from "@/lib/api/bookings-api";
import { getI18n } from "@/lib/i18n/server";
import { guestCount } from "@/lib/villas";

interface Props {
  booking: Booking;
  /** How it stands, under the price. */
  note: string;
  action: ReactNode;
}

export default async function TripRow({ booking, note, action }: Props) {
  const i18n = await getI18n();
  const nights = i18n.plural("count.night", "count.nights", booking.nights);
  return (
    <li className="vk-trip-row">
      <div className="vk-trip-photo">
        <Photo src={booking.image} alt="" sizes="(max-width: 760px) 100px, 150px" />
      </div>
      <div className="vk-trip-facts">
        <p>
          <Link href={`/trips/${booking._id}`}><b>{i18n.villa(booking.villaName)}</b></Link>
          <span>{i18n.place(booking.location.replace(/,\s*Nepal$/i, ""))}</span>
        </p>
        <p>
          <b>{i18n.dates(dayOf(booking.checkIn), dayOf(booking.checkOut))}</b>
          <span>{nights}, {guestCount(booking.guests, i18n)}</span>
        </p>
        <p>
          <b>{i18n.money(booking.totalPrice)}</b>
          <span>{note}</span>
        </p>
      </div>
      {action}
    </li>
  );
}
