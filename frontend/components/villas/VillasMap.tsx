"use client";

import Link from "next/link";
import Photo from "@/components/site/Photo";
import { nth } from "@/components/site/Words";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { LIST_MAP_PINS, Pin, VALLEY_MAP_PINS } from "@/lib/map-pins";
import { PLACES, PlaceKey, placeName, VillaSummary } from "@/lib/villas";

interface Props {
  villas: VillaSummary[];
  place: PlaceKey | "";
  query: string;
  onPlace: (place: PlaceKey | "") => void;
}

const at = ([left, top]: Pin) => ({ left: `${left}%`, top: `${top}%` });

/** The places around the capital, or one place with its villas. */
export default function VillasMap({ villas, place, query, onPlace }: Props) {
  const i18n = useI18n();
  const { t } = i18n;
  const countIn = (key: PlaceKey) => villas.filter((v) => v.place === key).length;
  const pokharaCount = countIn("pokhara");
  const label = (key: PlaceKey, count: number) => `${i18n.place(placeName(key))}, ${i18n.plural("count.villa", "count.villas", count)}`;

  return (
    <div className="vk-relief" role="group" aria-label={t("list.map")}>
      <div className="vk-relief-picture">
        <Photo key={place} src={place ? `/maps/${place}-list.jpg` : "/maps/valley.jpg"} alt="" sizes="100vw" />
      </div>
      {place
        ? stackSamePins(villas.filter((v) => v.slug && LIST_MAP_PINS[place][v.slug]), place).map(({ pin, group }, i) => (
            <div key={group[0].id} className="vk-relief-pin" style={{ ...at(pin), ...nth(i) }}>
              {group.map((villa) => (
                <Link key={villa.id} href={villa.href + query}>{i18n.villa(villa.name)}</Link>
              ))}
            </div>
          ))
        : PLACES.filter((p) => VALLEY_MAP_PINS[p.key] && countIn(p.key)).map((p, i) => (
            <div key={p.key} className="vk-relief-pin" style={{ ...at(VALLEY_MAP_PINS[p.key]), ...nth(i) }}>
              <button type="button" onClick={() => onPlace(p.key)}>{label(p.key, countIn(p.key))}</button>
            </div>
          ))}
      <div className="vk-relief-more">
        {place ? (
          <button type="button" className="vk-pill vk-pill-ink" onClick={() => onPlace("")}>{t("search.anywhere")}</button>
        ) : (
          pokharaCount > 0 && (
            <>
              <button type="button" className="vk-pill vk-pill-ink" onClick={() => onPlace("pokhara")}>{label("pokhara", pokharaCount)}</button>
              <span>{t("list.mapFar")}</span>
            </>
          )
        )}
      </div>
    </div>
  );
}

/** Two villas can share one spot. Their names then share one pin. */
function stackSamePins(villas: VillaSummary[], place: PlaceKey) {
  const groups = new Map<string, { pin: Pin; group: VillaSummary[] }>();
  for (const villa of villas) {
    const pin = LIST_MAP_PINS[place][villa.slug!];
    const key = pin.join();
    if (!groups.has(key)) groups.set(key, { pin, group: [] });
    groups.get(key)!.group.push(villa);
  }
  return [...groups.values()];
}
