import Photo from "@/components/site/Photo";
import { getI18n } from "@/lib/i18n/server";
import { PAGE_MAP_PINS } from "@/lib/map-pins";
import { placeName, VillaSummary } from "@/lib/villas";

/** The villa on a relief map of its hills. Nothing for villas that aren't on a map yet. */
export default async function VillaMap({ place, slug, name }: Pick<VillaSummary, "place" | "slug" | "name">) {
  const pin = place && slug ? PAGE_MAP_PINS[place][slug] : undefined;
  if (!place || !pin) return null;

  const i18n = await getI18n();
  const villa = i18n.villa(name);
  return (
    <>
      <div className="vk-villa-map">
        <Photo
          src={`/maps/${place}-page.jpg`}
          alt={i18n.t("villa.mapAlt", { place: i18n.place(placeName(place)), villa })}
          sizes="(max-width: 1080px) 100vw, 860px"
        />
        <span style={{ left: `${pin[0]}%`, top: `${pin[1]}%` }}><b>{villa}</b></span>
      </div>
      <p className="vk-note">{i18n.t("villa.mapNote")}</p>
    </>
  );
}
