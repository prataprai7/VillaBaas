"use client";

import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { guestCount } from "@/lib/villas";
import Icon from "./Icon";

interface Props {
  value: number;
  min?: number;
  max: number;
  emptyLabel?: string;
  onChange: (guests: number) => void;
}

/** With `min` 0, zero means "any number" and shows `emptyLabel`. */
export default function GuestStepper({ value, min = 1, max, emptyLabel, onChange }: Props) {
  const i18n = useI18n();
  return (
    <div className="vk-stepper">
      <button type="button" className="vk-round" aria-label={i18n.t("search.fewer")} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" />
      </button>
      <span aria-live="polite"><span key={value} className="vk-pop">{value === 0 && emptyLabel ? emptyLabel : guestCount(value, i18n)}</span></span>
      <button type="button" className="vk-round" aria-label={i18n.t("search.more")} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" />
      </button>
    </div>
  );
}
