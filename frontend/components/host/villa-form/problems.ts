import type { I18n } from "@/lib/i18n/create-i18n";
import { MAX_DESCRIPTION, MIN_PHOTOS, Problems, SECTIONS } from "@/lib/listing";
import type { SectionProps } from "./FormSection";

const NUMBERS: Partial<Record<keyof Problems, number>> = { photos: MIN_PHOTOS, description: MAX_DESCRIPTION };

export const explain = (problems: Problems, { t }: I18n): SectionProps["problems"] =>
  Object.fromEntries(Object.entries(problems).map(([field, key]) => [field, t(key, { n: NUMBERS[field as keyof Problems] ?? 0 })]));

/** Takes the visitor to the first thing that is missing or wrong. */
export function goToFirst(problems: Problems): void {
  const field = SECTIONS.flatMap((section) => section.fields).find((name) => problems[name]);
  // The name of the villa stands in a part that is called name too.
  if (field) goTo(field === "name" ? "form-name-text" : `form-${field}`);
}

export function goTo(id: string): void {
  const element = document.getElementById(id);
  element?.focus({ preventScroll: true });
  const isLow = element?.tagName === "SECTION";
  element?.scrollIntoView({ block: isLow ? "start" : "center" });
}
