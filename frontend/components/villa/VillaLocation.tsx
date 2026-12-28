import Photo from "@/components/site/Photo";
import type { Villa } from "@/lib/api/villas-api";
import { getI18n } from "@/lib/i18n/server";
import { PAGE_MAP_PINS } from "@/lib/map-pins";
import { placeName, VillaSummary } from "@/lib/villas";

export default async function VillaLocation({ villa, summary }: { villa: Villa; summary: VillaSummary }) {
  const i18n = await getI18n();
  const { t } = i18n;
  const { place, slug } = summary;
  const pin = place && slug ? PAGE_MAP_PINS[place][slug] : undefined;

  const facts = [
    [t("villa.address"), i18n.place(villa.address)],
    [t("villa.road"), villa.road && i18n.content(villa.road)],
    [t("villa.parking"), villa.parking && i18n.content(villa.parking)],
  ].filter(([, text]) => text);

  return (
    <section className="vk-villa-part">
      <h2>{t("villa.where")}</h2>
      {place && pin && (
        <>
          <div className="vk-villa-map">
            <Photo
              src={`/maps/${place}-page.jpg`}
              alt={t("villa.mapAlt", { place: i18n.place(placeName(place)), villa: i18n.villa(villa.name) })}
              sizes="(max-width: 1080px) 100vw, 860px"
            />
            <span style={{ left: `${pin[0]}%`, top: `${pin[1]}%` }}><b>{i18n.villa(villa.name)}</b></span>
          </div>
          <p className="vk-note">{t("villa.mapNote")}</p>
        </>
      )}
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
