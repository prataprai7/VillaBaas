import Link from "next/link";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import { RatingBadge } from "@/components/site/VillaCard";
import { getI18n } from "@/lib/i18n/server";
import { bedrooms, describePrice, guestCount, VillaSummary } from "@/lib/villas";

/** The design's four, with the photo it uses for each. Others step in when one of them isn't there. */
const PICKS: Record<string, string | undefined> = {
  "lavanya-villa": "https://www.villasnepal.com/storage/1677/conversions/ars02162-hero_avif.webp",
  "marsierra-villa": undefined,
  "pipal-tree-mountain-villa": "/photos/pipal-living.jpg",
  "methlang-villa-i": undefined,
};

export default async function FeaturedVillas({ villas }: { villas: VillaSummary[] }) {
  const i18n = await getI18n();
  const { t } = i18n;
  const picks = Object.keys(PICKS).flatMap((slug) => villas.filter((v) => v.slug === slug));
  const shown = [...picks, ...villas.filter((v) => !picks.includes(v))].slice(0, 4);

  return (
    <section className="vk-section">
      <div className="vk-section-head">
        <h2>{t("home.meet")}</h2>
        <Link className="vk-pill vk-pill-green" href="/villas">
          {t("home.seeAll", { n: villas.length })}
          <Icon name="arrow" size={18} strokeWidth={1.8} />
        </Link>
      </div>
      <div className="vk-featured">
        {shown.map((villa) => {
          const price = describePrice(villa, i18n);
          return (
            <article key={villa.id} className="vk-card">
              <div className="vk-card-photo">
                <Photo src={(villa.slug && PICKS[villa.slug]) || villa.img} alt="" sizes="(max-width: 760px) 100vw, 60vw" />
                <RatingBadge villa={villa} />
              </div>
              <div className="vk-featured-line">
                <h3><Link href={villa.href}>{i18n.villa(villa.name)}</Link></h3>
                <b>{price.amount}</b>
              </div>
              <div className="vk-featured-line">
                <p>{i18n.place(villa.area)}. {guestCount(villa.guests, i18n)}, {bedrooms(villa.rooms, i18n)}</p>
                <p>{price.who}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
