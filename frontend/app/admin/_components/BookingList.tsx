"use client";

import { ReactNode, useState } from "react";
import { markRefundSent } from "@/lib/actions/admin/booking-action";
import type { TeamBooking } from "@/lib/api/admin-bookings";
import { dayOf } from "@/lib/api/bookings-api";
import { createI18n } from "@/lib/i18n/create-i18n";
import AnswerRequest from "./AnswerRequest";
import ConfirmButton from "./ConfirmButton";

const { money, date, dates, moment, t } = createI18n("en");

const FILTERS = ["To do", "Waiting", "Booked", "Finished", "Closed"] as const;
type Filter = (typeof FILTERS)[number];

const hasRefund = (b: TeamBooking) => Boolean(b.refund && !b.refund.sentAt) || b.khaltiRefundsDue?.length > 0;

const SHOWS: Record<Filter, (b: TeamBooking) => boolean> = {
  "To do": (b) => b.stage === "requested" || hasRefund(b),
  Waiting: (b) => ["requested", "confirmed", "unpaid"].includes(b.stage),
  Booked: (b) => b.stage === "booked",
  Finished: (b) => b.stage === "completed",
  Closed: (b) => ["declined", "expired", "cancelled"].includes(b.stage),
};

const STAGES: Record<TeamBooking["stage"], string> = {
  requested: "Host to answer",
  confirmed: "Guest to pay",
  unpaid: "Guest to pay",
  booked: "Booked",
  completed: "Finished",
  declined: "Host said no",
  expired: "Ran out of time",
  cancelled: "Guest cancelled",
};

function Refunds({ booking }: { booking: TeamBooking }) {
  const amountOf = (pidx: string) => booking.khaltiAttempts?.find((attempt) => attempt.pidx === pidx)?.amount;
  const due = [
    ...(booking.refund && !booking.refund.sentAt
      ? [{ pidx: undefined, amount: booking.refund.amount, ids: booking.payments.map((p) => p.pidx), why: "The guest cancelled in time." }]
      : []),
    ...(booking.khaltiRefundsDue ?? []).map((pidx) => ({
      pidx,
      amount: amountOf(pidx),
      ids: [pidx],
      why: "Khalti took this payment, but the booking could not use it.",
    })),
  ];
  return due.map(({ pidx, amount, ids, why }) => (
    <div className="ab-refund" key={pidx ?? "refund"}>
      <p>
        <b>Send back {amount === undefined ? "this payment" : money(amount)}</b>
        <span>{why} Refund it on Khalti’s merchant page, then mark it here.</span>
        <span>Khalti payment: <code>{ids.join(", ")}</code></span>
      </p>
      <ConfirmButton
        label="I sent it back"
        question="Did you already refund it in Khalti? The guest will see it as sent."
        yes="Yes, it’s sent"
        onYes={() => markRefundSent(booking._id, pidx)}
      />
    </div>
  ));
}

function BookingItem({ booking }: { booking: TeamBooking }) {
  const { request, terms, host, userId } = booking;
  const guest = request?.guestName ?? (userId ? `${userId.firstName} ${userId.lastName}` : "Deleted account");
  const facts: [string, ReactNode][] = [
    ["Dates", `${dates(dayOf(booking.checkIn), dayOf(booking.checkOut))}, ${t(booking.nights === 1 ? "count.night" : "count.nights", { n: booking.nights })}`],
    ["Guests", booking.guests],
    ["Total", money(booking.totalPrice)],
    ["Paid", money(booking.amountPaid)],
  ];
  if (request) {
    facts.push(["Phone", <a key="phone" href={`tel:${request.phone.replace(/[^\d+]/g, "")}`}>{request.phone}</a>], ["Arrives", t(`arrival.${request.arrival}`)]);
  }
  if (userId?.email) facts.push(["Email", <a key="email" href={`mailto:${userId.email}`}>{userId.email}</a>]);
  if (terms?.advance) facts.push(["Pays first", money(terms.advance)]);
  if (terms?.refundUntil) facts.push(["Free to cancel until", date(dayOf(terms.refundUntil))]);
  if (host) facts.push(["Host", `${host.name}, ${host.phone}`]);
  if (booking.stage === "requested" && request) facts.push(["Answer by", moment(request.answerBy)]);
  if (booking.stage === "confirmed" && request?.payBy) facts.push(["Guest pays by", moment(request.payBy)]);
  if (booking.refund?.sentAt) facts.push(["Sent back", `${money(booking.refund.amount)}, ${moment(booking.refund.sentAt)}`]);

  return (
    <li className="ab-item">
      <div className="ab-head">
        <div>
          <h3>{guest}</h3>
          <p>{booking.villaName}{booking.code && `, ${booking.code}`}</p>
        </div>
        <span className={`ab-stage ab-${booking.stage}`}>{STAGES[booking.stage]}</span>
      </div>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {booking.stage === "requested" && booking.hostAnswers && (
        <p className="ab-note">The host got this request too and can answer it themselves. Only answer here if they ask you to.</p>
      )}
      {request?.message && <blockquote>{request.message}</blockquote>}
      <Refunds booking={booking} />
      {booking.stage === "requested" && <AnswerRequest booking={booking} />}
    </li>
  );
}

/** Every booking, with what the team has to do first. */
export default function BookingList({ bookings }: { bookings: TeamBooking[] }) {
  const [filter, setFilter] = useState<Filter>("To do");
  const shown = bookings.filter(SHOWS[filter]);
  // The request that runs out first is on top.
  if (filter === "To do") {
    shown.sort((a, b) => (a.request?.answerBy ?? "").localeCompare(b.request?.answerBy ?? ""));
  }
  return (
    <div className="ab">
      <h2>Bookings</h2>
      <p className="ab-lead">Hosts with an account answer their own requests. For the others, call the host, then answer here within 24 hours. The guest gets an email.</p>
      <div className="ab-filters" role="group" aria-label="Which bookings to show">
        {FILTERS.map((name) => (
          <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name} <span>{bookings.filter(SHOWS[name]).length}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="ab-empty">{filter === "To do" ? "Nothing to do. New requests show up here." : "No bookings here."}</p>
      ) : (
        <ul>{shown.map((booking) => <BookingItem key={booking._id} booking={booking} />)}</ul>
      )}
    </div>
  );
}
