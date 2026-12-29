import Link from "next/link";
import { Booking, dayOf, DeclineReason } from "@/lib/api/bookings-api";
import { todayInNepal } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/messages";
import { hrefOfVilla } from "@/lib/trips";
import StayScene from "./StayScene";
import StaySummary from "./StaySummary";

const DECLINED: Record<DeclineReason, [title: MessageKey, text: MessageKey]> = {
  dates: ["closed.declined", "closed.declinedText"],
  guests: ["closed.tooMany", "closed.tooManyText"],
  repairs: ["closed.repairs", "closed.repairsText"],
  other: ["closed.no", "closed.noText"],
};

function reason(booking: Booking): [title: MessageKey, text: MessageKey] {
  if (booking.stage === "declined") return DECLINED[booking.request?.declineReason ?? "dates"];
  if (booking.stage === "expired") {
    return booking.request?.answeredAt
      ? ["closed.unpaid", "closed.unpaidText"]
      : ["closed.unanswered", "closed.unansweredText"];
  }
  if (booking.refund) return ["closed.cancelled", booking.refund.sentAt ? "closed.refundSent" : "closed.refundDue"];
  return ["closed.cancelled", booking.amountPaid > 0 ? "closed.cancelledNoRefund" : "closed.cancelledFree"];
}

/** A stay that won't happen, why, and what happens with the money. */
export default async function ClosedTrip({ booking, photo }: { booking: Booking; photo: string }) {
  const { t, money, date, dates } = await getI18n();
  const [title, text] = reason(booking);
  const { refund } = booking;
  return (
    <StayScene
      photo={photo}
      summary={<StaySummary booking={booking} amount={money(booking.totalPrice)} amountLabel={t("book.total")} />}
    >
      <h1>{t(title)}</h1>
      <p>
        {t(text, {
          dates: dates(dayOf(booking.checkIn), dayOf(booking.checkOut)),
          amount: money(refund?.amount ?? booking.amountPaid),
          date: refund?.sentAt ? date(todayInNepal(new Date(refund.sentAt))) : "",
        })}
      </p>
      <Link className="vk-pill vk-pill-red" href={`${hrefOfVilla(booking)}#dates`}>{t("closed.otherDates")}</Link>
      <Link className="vk-pill vk-pill-line" href="/villas">{t("closed.otherVillas")}</Link>
    </StayScene>
  );
}
