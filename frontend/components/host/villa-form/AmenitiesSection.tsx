"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { ALL_AMENITIES, AMENITIES } from "@/lib/listing";
import FormSection, { SectionProps } from "./FormSection";

const GROUPS = [
  ["outside", "villa.outside"],
  ["inside", "villa.inside"],
  ["kitchen", "villa.kitchen"],
  ["safety", "villa.safety"],
] as const;

interface Props extends SectionProps {
  /** What is there, in the visitor's language. */
  labels: Record<string, string>;
}

export default function AmenitiesSection({ draft, change, problems, labels }: Props) {
  const { t } = useI18n();
  const { amenities } = draft;
  // Older villas have words of their own. They stay on the page after the host takes them off, so that can be undone.
  const [own] = useState(() => amenities.filter((item) => !ALL_AMENITIES.includes(item)));

  const toggle = (item: string) =>
    change((now) => ({
      amenities: now.amenities.includes(item) ? now.amenities.filter((other) => other !== item) : [...now.amenities, item],
    }));
  const chips = (title: string, items: readonly string[]) => (
    <fieldset key={title} className="vk-arrive">
      <legend>{title}</legend>
      <div>
        {items.map((item) => (
          <label key={item}>
            <input type="checkbox" checked={amenities.includes(item)} onChange={() => toggle(item)} />
            <span>{labels[item] ?? item}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <FormSection name="amenities" title={t("form.there")} problem={problems.amenities}>
      {GROUPS.map(([key, title]) => chips(t(title), AMENITIES[key]))}
      {own.length > 0 && chips(t("form.thereOther"), own)}
    </FormSection>
  );
}
