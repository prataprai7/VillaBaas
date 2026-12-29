"use client";

import GuestStepper from "@/components/site/GuestStepper";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import HostField from "./HostField";

const WEEK = [0, 1, 2, 3, 4, 5, 6];

/** Amounts as the host types them. */
export interface PriceTexts {
  price: string;
  weekendDays: number[];
  weekendPrice: string;
  guestsIncluded: number;
  extraGuestPrice: string;
}

export type PriceProblems = Partial<Record<"price" | "weekendPrice" | "extraGuestPrice", string>>;

interface Props {
  /** In front of the name of each field. */
  id: string;
  values: PriceTexts;
  /** How many fit. */
  guests: number;
  problems: PriceProblems;
  onChange: (part: Partial<PriceTexts>) => void;
}

export default function PriceFields({ id, values, guests, problems, onChange }: Props) {
  const i18n = useI18n();
  const { t } = i18n;
  const { weekendDays: weekend, guestsIncluded: included } = values;

  const field = (name: keyof PriceProblems) => ({
    id: `${id}-${name}`,
    value: values[name],
    problem: problems[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange({ [name]: event.target.value }),
  });
  const toggle = (day: number) =>
    onChange({ weekendDays: weekend.includes(day) ? weekend.filter((d) => d !== day) : [...weekend, day].sort() });

  return (
    <>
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
      {guests > 0 && (
        <div className="vk-usual-guests">
          <b>{t("cal.included")}</b>
          <GuestStepper value={included} max={guests} onChange={(guestsIncluded) => onChange({ guestsIncluded })} />
        </div>
      )}
      {included < guests && <HostField label={t("cal.extra")} note={t("cal.extraText")} {...field("extraGuestPrice")} />}
    </>
  );
}
