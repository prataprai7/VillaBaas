import { redirect } from "next/navigation";
import CheckPayment from "@/components/booking/CheckPayment";
import StaySummary from "@/components/booking/StaySummary";
import { fetchBooking } from "@/lib/api/bookings-server";
import { getServerUser } from "@/lib/api/server-cookies";
import { fetchVillaOf } from "@/lib/api/villas-server";
import { getI18n } from "@/lib/i18n/server";
import { summarize } from "@/lib/villas";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Khalti sends guests back here after its own page. */
export default async function PaymentReturnPage({ searchParams }: Props) {
  const { pidx, purchase_order_id: id } = await searchParams;
  if (typeof pidx !== "string" || typeof id !== "string") redirect("/trips");

  const path = `/trips/payment?${new URLSearchParams({ pidx, purchase_order_id: id })}`;
  const booking = await fetchBooking(id, path);
  const [villa, user, { t, money }] = await Promise.all([fetchVillaOf(booking.villaId), getServerUser(), getI18n()]);
  const amount = booking.payments.find((payment) => payment.pidx === pidx)?.amount ?? booking.amountDue;

  return (
    <CheckPayment
      bookingId={id}
      pidx={pidx}
      photo={villa ? summarize(villa).img : booking.image}
      email={String(user?.email ?? "")}
      summary={<StaySummary booking={booking} amount={money(amount)} amountLabel={t("check.sum")} />}
    />
  );
}
