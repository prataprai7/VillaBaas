import Link from "next/link";
import { dayOf } from "@/lib/api/bookings-api";
import { addDays, todayInNepal } from "@/lib/dates";
import { barsOf, blockedBars, clashOf, HostBooking, HostOverview } from "@/lib/host";
import { getI18n, ServerI18n } from "@/lib/i18n/server";
import { telHref } from "@/lib/phone";
import { guestCount } from "@/lib/villas";
import AnswerStay from "./AnswerStay";
import DayStrip from "./DayStrip";
import TimeLeft from "./TimeLeft";

const DAYS_BEFORE = 3;

function stageText(booking: HostBooking, { t, moment }: ServerI18n): string {
  switch (booking.stage) {
    case "confirmed":
      return booking.payBy ? t("req.stage.confirmed", { when: moment(booking.payBy) }) : t("req.paying");
    case "expired":
      return t(booking.answer === "accepted" ? "req.stage.unpaid" : "req.stage.unanswered");
    case "requested":
      return t("req.waiting");
    default:
      return t(`req.stage.${booking.stage}`);
  }
}

export default async function RequestDetails({ booking, host }: { booking: HostBooking; host: HostOverview }) {
  const i18n = await getI18n();
  const { t, money, dates, date } = i18n;
  const villa = host.villas.find((v) => v._id === booking.villaId)!;
  const [checkIn, checkOut] = [dayOf(booking.checkIn), dayOf(booking.checkOut)];
  const today = todayInNepal();
  const isWaiting = booking.stage === "requested";
  const clash = isWaiting ? clashOf(booking, villa, host.bookings) : null;
  const isLate = booking.refundUntil !== undefined && today > dayOf(booking.refundUntil);
  const paysAll = isLate || (booking.advance !== undefined && booking.advance >= booking.total);
  const rest = booking.total - booking.paid;

  // Said no because the dates aren't free, but guests can still ask for them.
  const canBlock =
    booking.stage === "declined" && booking.declineReason === "dates" && checkIn >= today && !clashOf(booking, villa, []).taken;

  const who = {
    name: booking.guestName,
    nights: i18n.plural("count.night", "count.nights", booking.nights),
    guests: guestCount(booking.guests, i18n),
    villa: i18n.villa(villa.name),
  };

  return (
    <article>
      {isWaiting && booking.answerBy ? (
        <TimeLeft until={booking.answerBy} i18n={i18n} />
      ) : (
        <span className={`vk-left vk-stage-${booking.stage}`}>{stageText(booking, i18n)}</span>
      )}
      <h2 id="request-title" tabIndex={-1}>{dates(checkIn, checkOut)}</h2>
      <p className="vk-bk-text">{t(host.villas.length > 1 ? "req.whoAt" : "req.who", who)}</p>

      {["requested", "confirmed", "booked"].includes(booking.stage) && (
        <DayStrip
          first={addDays(checkIn, -DAYS_BEFORE)}
          today={today}
          bars={[...barsOf(host.bookings, villa._id), ...blockedBars(villa)]}
          label={t("req.around")}
          i18n={i18n}
        />
      )}
      {booking.message && <blockquote className="vk-bk-box">{t("host.quote", { text: booking.message })}</blockquote>}

      <div className="vk-request-facts">
        <dl className="vk-sum">
          <div><dt>{t("req.pays", { name: booking.guestName })}</dt><dd>{money(booking.total)}</dd></div>
          <div><dt>{t("req.fee", { n: host.feePercent })}</dt><dd>−{money(booking.fee)}</dd></div>
          <div className="vk-sum-total"><dt>{t("host.youGet")}</dt><dd>{money(booking.net)}</dd></div>
        </dl>
        <ul>
          {booking.phone && (
            <li><a className="vk-guest-call" href={telHref(booking.phone)}>{t("today.call", { phone: booking.phone })}</a></li>
          )}
          {booking.arrival && (
            <li>
              <b>{t(`req.arrives.${booking.arrival}`)}</b>
              {villa.checkIn && <span>{t("req.checkIn", { time: i18n.time(villa.checkIn) })}</span>}
            </li>
          )}
          {isWaiting && (
            <li>
              {paysAll ? <b>{t("req.paysAll")}</b> : booking.advance && <b>{t("req.paysFirst", { amount: money(booking.advance) })}</b>}
              <span>{t("req.phoneLater")}</span>
            </li>
          )}
          {booking.stage === "booked" && (
            <li>
              <b>{booking.paysAtVilla ? t("trips.atVilla") : rest > 0 ? t("trip.paid", { amount: money(booking.paid) }) : t("trips.paidInFull")}</b>
              {!booking.paysAtVilla && rest > 0 && booking.refundUntil && <span>{t("today.restBy", { date: date(dayOf(booking.refundUntil)) })}</span>}
            </li>
          )}
        </ul>
      </div>

      {clash?.taken && <p className="vk-error">{t("req.taken")}</p>}
      {clash && !clash.taken && clash.others.length > 0 && (
        <p className="vk-bk-box">
          {clash.others.length === 1 ? t("req.other", { name: clash.others[0].guestName }) : t("req.others", { n: clash.others.length })}
        </p>
      )}
      {canBlock && (
        <Link className="vk-pill vk-pill-line" href={`/host/calendar?${new URLSearchParams({ villa: villa._id, from: checkIn, to: checkOut })}`}>
          {t("req.blockToo")}
        </Link>
      )}
      {booking.stage === "confirmed" && <p className="vk-bk-box">{t("req.accepted")}</p>}
      <AnswerStay
        id={booking._id}
        total={booking.total}
        waiting={isWaiting}
        canAccept={!clash?.taken}
        needsAdvance={booking.advance === undefined}
        needsRefundDays={booking.refundUntil === undefined}
      />
    </article>
  );
}
