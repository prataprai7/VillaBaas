import type { Villa } from "@/lib/api/villas-api";
import { getI18n } from "@/lib/i18n/server";
import type { VillaSummary } from "@/lib/villas";
import VillaMap from "./VillaMap";

export default async function VillaLocation({ villa, summary }: { villa: Villa; summary: VillaSummary }) {
  const i18n = await getI18n();
  const { t } = i18n;

  const facts = [
    [t("villa.address"), i18n.place(villa.address)],
    [t("villa.road"), villa.road && i18n.content(villa.road)],
    [t("villa.parking"), villa.parking && i18n.content(villa.parking)],
  ].filter(([, text]) => text);

  return (
    <section className="vk-villa-part">
      <h2>{t("villa.where")}</h2>
      <VillaMap {...summary} />
      <dl className="vk-location">
        {facts.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
