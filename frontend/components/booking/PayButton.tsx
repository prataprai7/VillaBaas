"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/site/Icon";
import { ApiError, startKhaltiPayment } from "@/lib/api/bookings-api";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

export default function PayButton({ bookingId }: { bookingId: string }) {
  const { t, server } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Going back from Khalti can show this page as it was left, with the button still busy.
  useEffect(() => {
    const wake = (event: PageTransitionEvent) => event.persisted && setBusy(false);
    window.addEventListener("pageshow", wake);
    return () => window.removeEventListener("pageshow", wake);
  }, []);

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const { payment_url } = await startKhaltiPayment(bookingId);
      window.location.assign(payment_url);
    } catch (problem) {
      const known = problem instanceof ApiError && problem.status < 500;
      setError(known ? server(problem.message) : t("bk.failed"));
      setBusy(false);
      // The booking may have been paid or closed in the meantime.
      if (known) router.refresh();
    }
  };

  return (
    <>
      {error && <p className="vk-error" role="alert">{error}</p>}
      <button type="button" className="vk-pill vk-pill-red vk-bk-go" disabled={busy} aria-busy={busy} onClick={pay}>
        {t(busy ? "pay.opening" : "pay.khalti")}
        {!busy && <Icon name="arrow" size={18} strokeWidth={1.8} />}
      </button>
    </>
  );
}
