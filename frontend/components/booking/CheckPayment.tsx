"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ApiError, checkKhaltiPayment } from "@/lib/api/bookings-api";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import StayScene from "./StayScene";
import Timeline from "./Timeline";

type State = "asking" | "waiting" | "unreachable" | "refund";

interface Props {
  bookingId: string;
  pidx: string;
  photo: string;
  email: string;
  summary: ReactNode;
}

const AGAIN_MS = 8_000;
const LEFT = ["User canceled", "Initiated"];
const FAILED = ["Expired", "Refunded", "Partially Refunded", "Failed"];

/** Khalti sent the guest back here. Only our server, after asking Khalti, decides if the payment counts. */
export default function CheckPayment({ bookingId, pidx, photo, email, summary }: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, setState] = useState<State>("asking");
  const [asked, setAsked] = useState(0);
  const [busy, setBusy] = useState(true);
  const running = useRef(false);

  const check = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const answer = await checkKhaltiPayment(bookingId, pidx);
      if ("_id" in answer) return router.replace(`/trips/${bookingId}?booked=1`);
      if (LEFT.includes(answer.status)) return router.replace(`/trips/${bookingId}/pay?note=left`);
      if (FAILED.includes(answer.status)) return router.replace(`/trips/${bookingId}/pay?note=failed`);
      setState("waiting");
    } catch (problem) {
      // 409: Khalti has the money, but the booking could not use it.
      setState(problem instanceof ApiError && problem.status === 409 ? "refund" : "unreachable");
    } finally {
      running.current = false;
      setBusy(false);
      setAsked((n) => n + 1);
    }
  }, [bookingId, pidx, router]);

  useEffect(() => {
    void check();
  }, [check]);

  // Look a few more times without being asked; most payments settle within a minute.
  useEffect(() => {
    if (state !== "waiting" || asked > 6) return;
    const timer = setTimeout(check, AGAIN_MS);
    return () => clearTimeout(timer);
  }, [state, asked, check]);

  if (state === "refund") {
    return (
      <StayScene photo={photo} summary={summary}>
        <h1>{t("check.refund")}</h1>
        <p role="alert">{t("check.refundText")}</p>
        <a className="vk-pill vk-pill-line" href="/trips">{t("trip.all")}</a>
      </StayScene>
    );
  }
  return (
    <StayScene photo={photo} summary={summary}>
      <h1>{t("check.title")}</h1>
      <p role="status">
        {state === "asking" && t("check.asking")}
        {state === "waiting" && <>{t(asked > 1 ? "check.still" : "check.waiting")} <b>{t("check.dontPay")}</b></>}
        {state === "unreachable" && <>{t("check.unreachable")} <b>{t("check.dontPay")}</b></>}
      </p>
      <Timeline
        moments={[
          { state: "done", title: t("check.back") },
          { state: "now", title: t("check.confirms"), text: t("check.email", { email }) },
          { state: "later", title: t("sent.yours"), text: t("sent.yoursText") },
        ]}
      />
      {state !== "asking" && (
        <>
          <hr />
          <p className="vk-note">{t("check.close")}</p>
          <button type="button" className="vk-pill vk-pill-line" disabled={busy} onClick={check}>
            {t(busy ? "check.askingShort" : "check.again")}
          </button>
        </>
      )}
    </StayScene>
  );
}
