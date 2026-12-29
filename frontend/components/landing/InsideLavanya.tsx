import Link from "next/link";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import { getI18n } from "@/lib/i18n/server";
import type { VillaSummary } from "@/lib/villas";

export default async function InsideLavanya({ villas }: { villas: VillaSummary[] }) {
  const i18n = await getI18n();
  const { t } = i18n;
  const villa = villas.find((v) => v.slug === "lavanya-villa");
  if (!villa) return null;

  const facts = [
    [villa.guests, t("home.factGuests")],
    [villa.rooms, t("home.factBedrooms")],
    [2, t("home.factMeals")],
  ] as const;
  const photo = (file: string, alt: string) => (
    <div className={`vk-inside-${file}`}>
      <Photo src={`/landing/lavanya-${file}.jpg`} alt={alt} sizes="(max-width: 760px) 100vw, 40vw" />
    </div>
  );

  return (
    <section className="vk-section vk-inside">
      <div className="vk-inside-text">
        <h2>{t("home.inside")}{" "}<br />{i18n.villa(villa.name)}</h2>
        <p>{t("home.lavanya")}</p>
        <dl className="vk-inside-facts">
          {facts.map(([n, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{i18n.number(n)}</dd>
            </div>
          ))}
        </dl>
        <Link className="vk-pill vk-pill-green" href={villa.href}>
          {t("home.seeVilla")}
          <Icon name="arrow" size={18} strokeWidth={1.8} />
        </Link>
      </div>
      {photo("living", t("home.altLiving"))}
      {photo("hammock", t("home.altHammock"))}
      {photo("stairs", t("home.altStairs"))}
      {photo("bedroom", t("home.altBedroom"))}
    </section>
  );
}
