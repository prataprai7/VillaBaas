"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TickButton from "@/components/site/TickButton";
import { ApiError, cancelBooking } from "@/lib/api/bookings-api";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

interface Props {
  id: string;
  /** What the guest has paid, and what of it comes back now. */
  paid: number;
  refund: number;
  /** The host hasn't answered yet. */
  request?: boolean;
}

export default function CancelBooking({ id, paid, refund, request }: Props) {
  const { t, money, server } = useI18n();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const keepRef = useRef<HTMLButtonElement>(null);

  // The harmless answer gets the keyboard.
  useEffect(() => {
    if (asking) keepRef.current?.focus();
  }, [asking]);

  const cancel = async () => {
    setBusy(true);
    setError("");
    try {
      await cancelBooking(id);
      setDone(true);
    } catch (problem) {
      setError(problem instanceof ApiError ? server(problem.message) : t("bk.failed"));
      setBusy(false);
    }
  };

  if (!asking) {
    return (
      <button type="button" className="vk-text-button vk-cancel-open" onClick={() => setAsking(true)}>
        {t(request ? "cancel.request" : "cancel.booking")}
      </button>
    );
  }
  return (
    <div className="vk-cancel" role="group" aria-labelledby="cancel-question">
      <p id="cancel-question">
        {paid === 0
          ? t("cancel.askFree")
          : refund > 0
            ? t("cancel.askRefund", { amount: money(refund) })
            : t("cancel.askNoRefund", { amount: money(paid) })}
      </p>
      {error && <p className="vk-error" role="alert">{error}</p>}
      <div>
        <TickButton className="vk-pill-ink" busy={busy} done={done} onTicked={() => router.refresh()} label={t("cancel.yes")} busyLabel={t("cancel.working")} onClick={cancel} />
        <button ref={keepRef} type="button" className="vk-pill vk-pill-line" disabled={busy} onClick={() => setAsking(false)}>
          {t("cancel.keep")}
        </button>
      </div>
    </div>
  );
}
