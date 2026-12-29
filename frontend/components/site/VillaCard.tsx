"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { bedrooms, describePrice, describeRating, VillaSummary } from "@/lib/villas";
import { StarIcon } from "./Icon";
import Photo from "./Photo";

interface Props {
  villa: VillaSummary;
  /** Added to the link, so the villa page opens with the dates and group already filled in. */
  query?: string;
  sizes?: string;
  priority?: boolean;
}

export function RatingBadge({ villa }: { villa: VillaSummary }) {
  const rating = describeRating(villa, useI18n());
  if (!rating) return null;
  return (
    <span className="vk-badge">
      <StarIcon />
      {rating}
    </span>
  );
}

export default function VillaCard({ villa, query = "", sizes = "(max-width: 760px) 100vw, 60vw", priority }: Props) {
  const i18n = useI18n();
  const price = describePrice(villa, i18n);
  return (
    <article className="vk-card">
      <div className="vk-card-photo">
        <Photo src={villa.img} alt="" sizes={sizes} priority={priority} />
        <RatingBadge villa={villa} />
      </div>
      <div className="vk-card-title">
        <h3>
          <Link href={villa.href + query}>{i18n.villa(villa.name)}</Link>
        </h3>
        <span>{i18n.t("size.sleeps", { n: villa.guests })}</span>
      </div>
      <p>{i18n.place(villa.area)}, {bedrooms(villa.rooms, i18n)}</p>
      <p><b>{price.amount}</b> {price.perNight}</p>
    </article>
  );
}
