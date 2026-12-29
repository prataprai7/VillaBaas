"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import FormSection, { SectionProps } from "./FormSection";

const ADVANCES = ["percent 50", "percent 20", "percent 100"];
const REFUNDS = ["14", "7"];

/** How much books the villa, and until when a guest can cancel for free. */
export default function TermsSection({ draft, change, problems, isNew }: SectionProps) {
  const { t, money } = useI18n();
  // A villa can have a rule of its own, or none that we know of. Hosts can always go back to that.
  const [first] = useState({ advance: draft.advance, refundDays: draft.refundDays });
  const choices = (usual: string[], now: string) =>
    usual.includes(now) || (isNew && !now) ? usual : [...usual, now];

  const advanceLabel = (value: string) => {
    const [kind, amount] = value.split(" ");
    if (!amount) return t("form.termsAsk");
    if (kind === "amount") return money(Number(amount));
    if (amount === "50") return t("form.advanceHalf");
    return amount === "100" ? t("form.advanceFull") : t("form.advancePart", { n: Number(amount) });
  };
  const refundLabel = (value: string) =>
    value === "" ? t("form.termsAsk") : value === "0" ? t("form.refundAny") : t("form.refundDays", { n: Number(value) });

  return (
    <FormSection name="terms" title={t("villa.paying")}>
      <fieldset id="form-advance" className="vk-arrive" tabIndex={-1}>
        <legend>{t("form.advance")}</legend>
        <div>
          {choices(ADVANCES, first.advance).map((value) => (
            <label key={value}>
              <input type="radio" name="advance" checked={draft.advance === value && (value !== "" || !isNew)} onChange={() => change({ advance: value })} />
              <span>{advanceLabel(value)}</span>
            </label>
          ))}
        </div>
        {problems.advance && <p className="vk-input-problem" role="alert">{problems.advance}</p>}
      </fieldset>
      <fieldset id="form-refundDays" className="vk-form-refund" tabIndex={-1}>
        <legend>{t("form.refund")}</legend>
        {choices(REFUNDS, first.refundDays).map((value) => (
          <label key={value}>
            <input type="radio" name="refund" checked={draft.refundDays === value} onChange={() => change({ refundDays: value })} />
            <span>
              <b>{refundLabel(value)}</b>
              {value !== "" && <span>{t("form.refundText")}</span>}
            </span>
          </label>
        ))}
        {problems.refundDays && <p className="vk-input-problem" role="alert">{problems.refundDays}</p>}
      </fieldset>
    </FormSection>
  );
}
