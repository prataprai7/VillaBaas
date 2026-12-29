"use client";

import { FormEvent, useState, useTransition } from "react";
import GuestStepper from "@/components/site/GuestStepper";
import Icon from "@/components/site/Icon";
import { HostAnswer, savePrices } from "@/lib/actions/host-action";
import { HostVilla, readAmount } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import HostField from "./HostField";
import { isPrice } from "./NightsPanel";

const WEEK = [0, 1, 2, 3, 4, 5, 6];

type Field = "price" | "weekendPrice" | "extraGuestPrice";

/** What a night costs when it has no price of its own. */
export default function UsualPricesForm({ villa }: { villa: HostVilla }) {
  const i18n = useI18n();
  const { t, number, server } = i18n;
  const { pricing } = villa;
  const show = (amount?: number) => (amount ? number(amount) : "");

  const [texts, setTexts] = useState<Record<Field, string>>({
    price: show(villa.price),
    weekendPrice: show(pricing?.otherDaysPrice),
    extraGuestPrice: show(pricing?.extraGuestPrice),
  });
  const [weekend, setWeekend] = useState(pricing?.days?.length ? WEEK.filter((day) => !pricing.days!.includes(day)) : []);
  const [included, setIncluded] = useState(Math.min(pricing?.guestsIncluded ?? villa.guests, villa.guests));
  const [problems, setProblems] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, startWork] = useTransition();

  const field = (name: Field) => ({
    id: `usual-${name}`,
    value: texts[name],
    problem: problems[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setTexts({ ...texts, [name]: event.target.value });
      setProblems({ ...problems, [name]: undefined });
      setSaved(false);
    },
  });

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const price = readAmount(texts.price);
    const weekendPrice = readAmount(texts.weekendPrice);
    const extra = readAmount(texts.extraGuestPrice);
    const asksExtra = included < villa.guests;
    const found: typeof problems = {
      ...(!isPrice(price) && { price: t("cal.priceProblem") }),
      ...(weekend.length > 0 && !isPrice(weekendPrice) && { weekendPrice: t("cal.priceProblem") }),
      ...(asksExtra && texts.extraGuestPrice.trim() !== "" && !extra && { extraGuestPrice: t("cal.extraProblem") }),
    };
    setProblems(found);
    const first = Object.keys(found)[0];
    if (first) return void document.getElementById(`usual-${first}`)?.focus();

    startWork(async () => {
      setError("");
      const answer = await savePrices(villa._id, {
        price: price!,
        weekendDays: weekend,
        ...(weekend.length > 0 && { weekendPrice: weekendPrice! }),
        guestsIncluded: included,
        ...(asksExtra && extra && { extraGuestPrice: extra }),
      }).catch((): HostAnswer => ({ ok: false }));
      setSaved(answer.ok);
      if (!answer.ok) setError(answer.message ? server(answer.message) : t("bk.failed"));
    });
  };

  const toggle = (day: number) => {
    setSaved(false);
    setWeekend(weekend.includes(day) ? weekend.filter((d) => d !== day) : [...weekend, day].sort());
  };

  return (
    <section className="vk-bk-card vk-bk-raised">
      <h2>{t("cal.usualTitle")}</h2>
      <p className="vk-bk-text">{t("cal.usualText")}</p>
      <form className="vk-usual" onSubmit={save} noValidate>
        <HostField label={t("cal.usualPrice")} {...field("price")} />
        <fieldset className="vk-arrive vk-week">
          <legend>{t("cal.weekend")}</legend>
          <div>
            {WEEK.map((day) => (
              <label key={day}>
                <input type="checkbox" checked={weekend.includes(day)} disabled={!weekend.includes(day) && weekend.length === 6} onChange={() => toggle(day)} />
                <span>{i18n.weekdayNames[day]}</span>
              </label>
            ))}
          </div>
          <p className="vk-note">{t(weekend.length === 6 ? "cal.weekendAll" : "cal.weekendText")}</p>
        </fieldset>
        {weekend.length > 0 && <HostField label={t("cal.weekendPrice", { days: i18n.weekdays(weekend) })} {...field("weekendPrice")} />}
        <div className="vk-usual-guests">
          <b>{t("cal.included")}</b>
          <GuestStepper
            value={included}
            max={villa.guests}
            onChange={(guests) => {
              setIncluded(guests);
              setSaved(false);
            }}
          />
        </div>
        {included < villa.guests && <HostField label={t("cal.extra")} note={t("cal.extraText")} {...field("extraGuestPrice")} />}
        {error && <p className="vk-error" role="alert">{error}</p>}
        <button type="submit" className="vk-pill vk-pill-line" disabled={busy} aria-busy={busy}>{t(busy ? "host.saving" : "cal.saveUsual")}</button>
        <p className="vk-saved" role="status">{saved && <><Icon name="tick" size={18} />{t("cal.saved")}</>}</p>
      </form>
    </section>
  );
}
