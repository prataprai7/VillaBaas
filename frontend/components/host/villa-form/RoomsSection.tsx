"use client";

import Icon from "@/components/site/Icon";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { COUNTS, MOST } from "@/lib/listing";
import FormSection, { SectionProps } from "./FormSection";

const WORDS = {
  guests: ["form.guests", "form.guestsText"],
  rooms: ["form.bedrooms", "form.bedroomsText"],
  beds: ["form.beds", "form.bedsText"],
  baths: ["form.baths", "form.bathsText"],
} as const;

export default function RoomsSection({ draft, change, problems }: SectionProps) {
  const { t, number } = useI18n();
  return (
    <FormSection name="counts" title={t("form.rooms")} problem={problems.counts}>
      <ul className="vk-form-counts">
        {COUNTS.map((what) => {
          const [label, text] = WORDS[what];
          const value = draft[what];
          return (
            <li key={what} role="group" aria-label={t(label)}>
              <p><b>{t(label)}</b><span>{t(text)}</span></p>
              <button
                type="button"
                className="vk-round"
                aria-label={t("form.fewer", { what: t(label) })}
                disabled={value <= 1}
                onClick={() => change((now) => ({ [what]: now[what] - 1 }))}
              >
                <Icon name="minus" />
              </button>
              <output><span key={value} className="vk-pop">{number(value)}</span></output>
              <button
                type="button"
                className="vk-round"
                aria-label={t("form.more", { what: t(label) })}
                disabled={value >= MOST[what]}
                onClick={() => change((now) => ({ [what]: now[what] + 1 }))}
              >
                <Icon name="plus" />
              </button>
            </li>
          );
        })}
      </ul>
    </FormSection>
  );
}
