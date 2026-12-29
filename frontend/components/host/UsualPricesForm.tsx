"use client";

import { FormEvent, useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import TickButton from "@/components/site/TickButton";
import { savePrices } from "@/lib/actions/host-action";
import type { HostAnswer } from "@/lib/api/host-server";
import { HostVilla, isPrice, readAmount } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import PriceFields, { PriceProblems, PriceTexts } from "./PriceFields";

const WEEK = [0, 1, 2, 3, 4, 5, 6];

/** What a night costs when it has no price of its own. */
export default function UsualPricesForm({ villa }: { villa: HostVilla }) {
  const { t, number, server } = useI18n();
  const { pricing } = villa;
  const show = (amount?: number) => (amount ? number(amount) : "");

  const [values, setValues] = useState<PriceTexts>({
    price: show(villa.price),
    weekendDays: pricing?.days?.length ? WEEK.filter((day) => !pricing.days!.includes(day)) : [],
    weekendPrice: show(pricing?.otherDaysPrice),
    guestsIncluded: Math.min(pricing?.guestsIncluded ?? villa.guests, villa.guests),
    extraGuestPrice: show(pricing?.extraGuestPrice),
  });
  const [problems, setProblems] = useState<PriceProblems>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, startWork] = useTransition();

  const change = (part: Partial<PriceTexts>) => {
    setValues({ ...values, ...part });
    setProblems(Object.fromEntries(Object.entries(problems).filter(([field]) => !(field in part))));
    setSaved(false);
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { weekendDays, guestsIncluded } = values;
    const price = readAmount(values.price);
    const weekendPrice = readAmount(values.weekendPrice);
    const extra = readAmount(values.extraGuestPrice);
    const asksExtra = guestsIncluded < villa.guests;
    const found: PriceProblems = {
      ...(!isPrice(price) && { price: t("cal.priceProblem") }),
      ...(weekendDays.length > 0 && !isPrice(weekendPrice) && { weekendPrice: t("cal.priceProblem") }),
      ...(asksExtra && values.extraGuestPrice.trim() !== "" && !extra && { extraGuestPrice: t("cal.extraProblem") }),
    };
    setProblems(found);
    const first = Object.keys(found)[0];
    if (first) return void document.getElementById(`usual-${first}`)?.focus();

    startWork(async () => {
      setError("");
      const answer = await savePrices(villa._id, {
        price: price!,
        weekendDays,
        ...(weekendDays.length > 0 && { weekendPrice: weekendPrice! }),
        guestsIncluded,
        ...(asksExtra && extra && { extraGuestPrice: extra }),
      }).catch((): HostAnswer => ({ ok: false }));
      setSaved(answer.ok);
      if (!answer.ok) setError(answer.message ? server(answer.message) : t("bk.failed"));
    });
  };

  return (
    <section className="vk-bk-card vk-bk-raised">
      <h2>{t("cal.usualTitle")}</h2>
      <p className="vk-bk-text">{t("cal.usualText")}</p>
      <form className="vk-usual" onSubmit={save} noValidate>
        <PriceFields id="usual" values={values} guests={villa.guests} problems={problems} onChange={change} />
        {error && <p className="vk-error" role="alert">{error}</p>}
        <TickButton type="submit" className="vk-pill-line" busy={busy} done={saved && !busy} label={t("cal.saveUsual")} busyLabel={t("host.saving")} />
        <p className="vk-saved" role="status">{saved && <><Icon name="tick" size={18} />{t("cal.saved")}</>}</p>
      </form>
    </section>
  );
}
