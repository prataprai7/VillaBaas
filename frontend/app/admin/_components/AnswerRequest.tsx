"use client";

import { FormEvent, useState, useTransition } from "react";
import { acceptRequest, declineRequest, findHost } from "@/lib/actions/admin/booking-action";
import type { TeamBooking } from "@/lib/api/admin-bookings";
import ConfirmButton from "./ConfirmButton";

/** The team writes down what the host said, until hosts have their own pages. */
export default function AnswerRequest({ booking }: { booking: TeamBooking }) {
  const [host, setHost] = useState<{ name: string; phone: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();
  const { advance, refundUntil } = booking.terms ?? {};

  const open = () =>
    startWork(async () => {
      const known = await findHost(booking._id);
      if (known.ok) setHost(known.data ?? { name: "", phone: "" });
      else setError(known.message);
    });

  const accept = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const number = (name: string) => (form.get(name) ? Number(form.get(name)) : undefined);
    setError("");
    startWork(async () => {
      const result = await acceptRequest(booking._id, {
        hostName: String(form.get("hostName")),
        hostPhone: String(form.get("hostPhone")),
        advance: number("advance"),
        refundDays: number("refundDays"),
      });
      if (!result.ok) setError(result.message);
    });
  };

  const problem = error && <p className="ab-error" role="alert">{error}</p>;

  if (!host) {
    return (
      <div className="ab-actions">
        {problem}
        <button type="button" className="ab-button ab-dark" disabled={busy} onClick={open}>
          {busy ? "Opening…" : "The host said yes"}
        </button>
        <ConfirmButton
          label="The host said no"
          question="Close this request? The guest gets an email that these dates aren’t free."
          yes="Yes, close it"
          onYes={() => declineRequest(booking._id)}
        />
      </div>
    );
  }
  return (
    <form className="ab-form" onSubmit={accept}>
      <p>The guest sees the host’s name and number after paying. The dates are held for 24 hours.</p>
      <label>
        Host’s name
        <input name="hostName" required minLength={2} maxLength={100} defaultValue={host.name} autoFocus />
      </label>
      <label>
        Host’s phone
        <input name="hostPhone" type="tel" required minLength={7} maxLength={20} defaultValue={host.phone} />
      </label>
      {!advance && (
        <label>
          Paid first, in NPR
          <input name="advance" type="number" inputMode="numeric" required min={1} max={booking.totalPrice} />
        </label>
      )}
      {!refundUntil && (
        <label>
          Free to cancel until this many days before arrival
          <input name="refundDays" type="number" inputMode="numeric" required min={0} max={365} />
        </label>
      )}
      {problem}
      <div className="ab-actions">
        <button type="submit" className="ab-button ab-dark" disabled={busy}>{busy ? "Saving…" : "Confirm the dates"}</button>
        <button type="button" className="ab-button" disabled={busy} onClick={() => setHost(null)}>Go back</button>
      </div>
    </form>
  );
}
