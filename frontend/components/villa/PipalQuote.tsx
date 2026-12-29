import Photo from "@/components/site/Photo";
import { getI18n } from "@/lib/i18n/server";

/** What guests said on other sites. Only this villa has a quote we may show so far. */
export default async function PipalQuote() {
  const { t } = await getI18n();
  return (
    <section className="vk-quote">
      <div className="vk-quote-photo"><Photo src="/photos/pipal-view.jpg" alt={t("villa.quoteAlt")} sizes="100vw" /></div>
      <div className="vk-quote-card">
        <blockquote>
          <h2>{t("villa.quote")}</h2>
          <p>{t("villa.quoteBy")}</p>
        </blockquote>
        <div>
          <strong>{t("villa.vrbo")}</strong>
          <span>{t("villa.vrboText")}</span>
          <strong>{t("villa.google")}</strong>
          <span>{t("villa.googleText")}</span>
        </div>
      </div>
    </section>
  );
}
