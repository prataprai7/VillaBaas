"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState, useTransition } from "react";
import TickButton from "@/components/site/TickButton";
import { acceptStay, declineStay } from "@/lib/actions/host-action";
import type { HostAnswer } from "@/lib/api/host-server";
import { DECLINE_REASONS, DeclineReason } from "@/lib/api/bookings-api";
import { readAmount } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import HostField from "./HostField";

interface Props {
  id: string;
  total: number;
  /** Still to be answered. */
  waiting: boolean;
  canAccept: boolean;
  /** What the villa doesn't say, so the host has to. */
  needsAdvance: boolean;
  needsRefundDays: boolean;
}

type Step = "choose" | "terms" | "decline";

export default function AnswerStay(props: Props) {
  const { t, money, server } = useI18n();
  const { id, total, waiting, needsAdvance, needsRefundDays } = props;
  const router = useRouter();
  const [step, setStep] = useState<Step>("choose");
  const [error, setError] = useState("");
  const [problems, setProblems] = useState<{ advance?: string; refundDays?: string }>({});
  const [done, setDone] = useState(false);
  const [busy, startWork] = useTransition();

  // The buttons go away with the answer, so the keyboard moves to what the page says now.
  const wasWaiting = useRef(waiting);
  useEffect(() => {
    if (wasWaiting.current && !waiting) document.getElementById("request-title")?.focus();
    wasWaiting.current = waiting;
  }, [waiting]);

  const send = (work: () => Promise<HostAnswer>) =>
    startWork(async () => {
      setError("");
      const answer = await work().catch((): HostAnswer => ({ ok: false }));
      // The list opens on the next request, so stay with this one to show how it stands.
      if (answer.ok) {
        setDone(true);
        router.replace(`/host/requests/${id}`, { scroll: false });
      } else setError(answer.message ? server(answer.message) : t("bk.failed"));
    });

  const accept = () => (needsAdvance || needsRefundDays ? setStep("terms") : send(() => acceptStay(id, {})));

  const sendTerms = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const advance = readAmount(String(form.get("advance") ?? ""));
    const refundDays = readAmount(String(form.get("refundDays") ?? ""));
    const found = {
      ...(needsAdvance && (!advance || advance > total) && { advance: t("req.advanceProblem", { amount: money(total) }) }),
      ...(needsRefundDays && (refundDays === null || refundDays > 365) && { refundDays: t("req.refundProblem") }),
    };
    setProblems(found);
    const first = Object.keys(found)[0];
    if (first) return void document.getElementById(`answer-${first}`)?.focus();
    send(() => acceptStay(id, { ...(needsAdvance && { advance: advance! }), ...(needsRefundDays && { refundDays: refundDays! }) }));
  };

  const sendNo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason") as DeclineReason;
    send(() => declineStay(id, reason));
  };

  const problem = error && <p className="vk-error" role="alert">{error}</p>;

  // The host or the team answered, or the time ran out while the page was open.
  if (!waiting && !done) return problem || null;
  const tick = { busy, done, onTicked: () => setDone(false) };

  if (step === "terms") {
    return (
      <form className="vk-answer" onSubmit={sendTerms} noValidate>
        <p>{t("req.termsLead")}</p>
        {needsAdvance && <HostField id="answer-advance" name="advance" label={t("req.advance")} problem={problems.advance} autoFocus />}
        {needsRefundDays && <HostField id="answer-refundDays" name="refundDays" label={t("req.refundDays")} problem={problems.refundDays} />}
        {problem}
        <div className="vk-answer-buttons">
          <TickButton type="submit" className="vk-pill-red" {...tick} label={t("req.accept")} busyLabel={t("req.accepting")} />
          <button type="button" className="vk-pill vk-pill-line" disabled={busy} onClick={() => setStep("choose")}>{t("req.back")}</button>
        </div>
      </form>
    );
  }
  if (step === "decline") {
    return (
      <form className="vk-answer" onSubmit={sendNo}>
        <fieldset className="vk-arrive">
          <legend>{t("req.why")}</legend>
          <div>
            {DECLINE_REASONS.map((reason, i) => (
              <label key={reason}>
                <input type="radio" name="reason" value={reason} defaultChecked={i === 0} autoFocus={i === 0} />
                <span>{t(`req.why.${reason}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="vk-note">{t("req.whyText")}</p>
        {problem}
        <div className="vk-answer-buttons">
          <TickButton type="submit" className="vk-pill-ink" {...tick} label={t("req.declineSend")} busyLabel={t("req.declining")} />
          <button type="button" className="vk-pill vk-pill-line" disabled={busy} onClick={() => setStep("choose")}>{t("req.back")}</button>
        </div>
      </form>
    );
  }
  return (
    <div className="vk-answer">
      {problem}
      <div className="vk-answer-buttons">
        {props.canAccept && (
          <TickButton className="vk-pill-red vk-answer-yes" {...tick} arrow label={t("req.accept")} busyLabel={t("req.accepting")} onClick={accept} />
        )}
        <button type="button" className="vk-pill vk-pill-line" disabled={busy} onClick={() => setStep("decline")}>{t("req.decline")}</button>
      </div>
    </div>
  );
}
