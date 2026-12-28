import Link from "next/link";
import Photo from "@/components/site/Photo";
import { getI18n } from "@/lib/i18n/server";
import { lowestPrice, PlaceKey, placeLine, placeName, VillaSummary } from "@/lib/villas";

const SHOWN: PlaceKey[] = ["dhulikhel", "nagarkot", "shivapuri", "chitlang", "pokhara"];

export default async function PlacesSection({ villas }: { villas: VillaSummary[] }) {
  const i18n = await getI18n();
  const { t } = i18n;
  const places = SHOWN.map((key) => ({ key, villas: villas.filter((v) => v.place === key) })).filter((p) => p.villas.length);
  const pahad = villas.find((v) => v.slug === "pahad-farmhouse");
  if (!places.length) return null;

  return (
    <section id="places" className="vk-places">
      <div className="vk-places-list">
        <h2>{t("home.wake")}</h2>
        <ul>
          {places.map((place) => {
            const price = lowestPrice(place.villas);
            return (
              <li key={place.key}>
                <Link href={`/villas?place=${place.key}`}>
                  <span>
                    <strong>{i18n.place(placeName(place.key))}</strong>
                    <small>{t(placeLine(place.key))}</small>
                  </span>
                  {price && <b>{t("price.from", { price: i18n.money(price) })}</b>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="vk-places-photo">
        <Photo src="/landing/pahad-farmhouse.jpg" alt={t("home.pahadAlt")} sizes="(max-width: 960px) 100vw, 50vw" />
        {pahad && (
          <Link className="vk-label" href={pahad.href}>
            {i18n.villa(pahad.name)}, {i18n.place("Dahachowk")}
          </Link>
        )}
      </div>
    </section>
  );
}
