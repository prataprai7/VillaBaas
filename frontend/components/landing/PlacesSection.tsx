"use client";

import Link from "next/link";
import { useState } from "react";
import Photo from "@/components/site/Photo";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { lowestPrice, PlaceKey, placeLine, placeName, VillaSummary } from "@/lib/villas";

const SHOWN: PlaceKey[] = ["dhulikhel", "nagarkot", "shivapuri", "chitlang", "pokhara"];

/** The photo starts at Pahad Farmhouse and follows the place under the pointer. */
export default function PlacesSection({ villas }: { villas: VillaSummary[] }) {
  const i18n = useI18n();
  const { t } = i18n;
  // The last two photos shown. The older one stays underneath while the newer one appears.
  const [views, setViews] = useState<{ turn: number; villa: VillaSummary }[]>([]);
  const view = views.at(-1)?.villa;

  const places = SHOWN.map((key) => ({ key, villas: villas.filter((v) => v.place === key) })).filter((p) => p.villas.length);
  const labelled = view ?? villas.find((v) => v.slug === "pahad-farmhouse");
  if (!places.length) return null;

  const show = (villa: VillaSummary) => {
    if (villa.id === view?.id) return;
    setViews((old) => [...old.slice(-1), { turn: (old.at(-1)?.turn ?? 0) + 1, villa }]);
  };

  return (
    <section id="places" className="vk-places">
      <div className="vk-places-list">
        <h2>{t("home.wake")}</h2>
        <ul>
          {places.map((place) => {
            const price = lowestPrice(place.villas);
            return (
              <li key={place.key}>
                <Link
                  href={`/villas?place=${place.key}`}
                  onPointerEnter={(event) => event.pointerType === "mouse" && show(place.villas[0])}
                  onFocus={() => show(place.villas[0])}
                >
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
        <Photo src="/landing/pahad-farmhouse.jpg" alt={view ? "" : t("home.pahadAlt")} sizes="(max-width: 960px) 100vw, 50vw" />
        {views.map(({ turn, villa }) => (
          <div key={turn} className="vk-places-view">
            <Photo src={villa.img} alt="" sizes="(max-width: 960px) 100vw, 50vw" />
          </div>
        ))}
        {labelled && (
          <Link className="vk-label" href={labelled.href}>
            {i18n.villa(labelled.name)}, {i18n.place(labelled.area)}
          </Link>
        )}
      </div>
    </section>
  );
}
