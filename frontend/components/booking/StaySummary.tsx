import type { Booking } from "@/lib/api/bookings-api";
import { dayOf } from "@/lib/api/bookings-api";
import { getI18n } from "@/lib/i18n/server";
import { guestCount } from "@/lib/villas";

interface Props {
  booking: Booking;
  amount: string;
  amountLabel: string;
}

export default async function StaySummary({ booking, amount, amountLabel }: Props) {
  const i18n = await getI18n();
  const facts = [
    [i18n.dates(dayOf(booking.checkIn), dayOf(booking.checkOut)), i18n.plural("count.night", "count.nights", booking.nights)],
    [guestCount(booking.guests, i18n), i18n.t("bk.whole")],
    [amount, amountLabel],
  ];
  return (
    <>
      <h2>{i18n.villa(booking.villaName)}</h2>
      <dl>
        {facts.map(([fact, detail]) => (
          <div key={detail}>
            <dt>{fact}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
