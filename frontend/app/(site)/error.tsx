"use client";

import { useI18n } from "@/lib/i18n/PreferencesProvider";

export default function SiteError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <section className="vk-message">
      <h1>{t("error.title")}</h1>
      <p>{t("error.text")}</p>
      <button type="button" className="vk-pill vk-pill-red" onClick={reset}>{t("common.tryAgain")}</button>
    </section>
  );
}
