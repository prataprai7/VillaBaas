"use client";

import Photo from "@/components/site/Photo";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import type { VillaDraft } from "@/lib/listing";
import { bedrooms, guestCount, isPlaceKey, placeName } from "@/lib/villas";

type Shown = Pick<VillaDraft, "photos" | "name" | "place" | "area" | "guests" | "rooms" | "beds">;

/** The villa the way it stands in the list of villas. */
export default function VillaPreview({ villa, price }: { villa: Shown; price?: number | null }) {
  const i18n = useI18n();
  const { t, plural } = i18n;
  const town = isPlaceKey(villa.place) ? placeName(villa.place) : "";
  // The area of a villa on the site has the town in it already.
  const where = [villa.area.trim(), !villa.area.includes(town) && town].filter(Boolean).join(", ") || town;
  const size = [
    villa.guests > 0 && guestCount(villa.guests, i18n),
    villa.rooms > 0 && bedrooms(villa.rooms, i18n),
    villa.beds > 0 && plural("size.bed", "size.beds", villa.beds),
  ].filter(Boolean);

  return (
    <div className="vk-form-preview">
      <p className="vk-note">{t("edit.preview")}</p>
      <div className="vk-today-photo">
        {villa.photos[0] && <Photo key={villa.photos[0]} src={villa.photos[0]} alt="" sizes="(max-width: 1080px) 100vw, 400px" />}
      </div>
      <h3>{villa.name.trim() ? i18n.villa(villa.name) : t("add.unnamed")}</h3>
      {where && <p>{i18n.place(where)}</p>}
      {size.length > 0 && <p>{size.join(", ")}</p>}
      {price ? <p><b>{t("price.from", { price: i18n.money(price) })}</b></p> : null}
    </div>
  );
}
