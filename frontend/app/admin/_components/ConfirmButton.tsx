"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/lib/actions/admin/booking-action";

interface Props {
  label: string;
  question: string;
  yes: string;
  onYes: () => Promise<Result>;
}

/** A button that asks once more, for steps that can't be taken back. */
export default function ConfirmButton({ label, question, yes, onYes }: Props) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();

  const go = () =>
    startWork(async () => {
      const result = await onYes();
      if (!result.ok) setError(result.message);
    });

  if (!asking) return <button type="button" className="ab-button" onClick={() => setAsking(true)}>{label}</button>;
  return (
    <div className="ab-confirm" role="group" aria-label={question}>
      <p>{question}</p>
      {error && <p className="ab-error" role="alert">{error}</p>}
      <button type="button" className="ab-button ab-dark" disabled={busy} onClick={go}>{busy ? "Saving…" : yes}</button>
      <button type="button" className="ab-button" disabled={busy} autoFocus onClick={() => setAsking(false)}>Go back</button>
    </div>
  );
}
