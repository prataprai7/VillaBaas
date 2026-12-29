import Link from "next/link";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import Words from "@/components/site/Words";
import { getI18n } from "@/lib/i18n/server";
import { describePrice, VillaSummary } from "@/lib/villas";

export default async function Hero({ villas }: { villas: VillaSummary[] }) {
  const i18n = await getI18n();
  const { t } = i18n;
  const villa = villas.find((v) => v.slug === "pipal-tree-mountain-villa");
  const price = villa && describePrice(villa, i18n);

  return (
    <section className="vk-hero">
      <div className="vk-hero-photo">
        <Photo src="/landing/hero.jpg" alt={t("home.heroAlt")} sizes="100vw" priority quality={82} />
      </div>
      <div className="vk-hero-text">
        <h1>
          <Words lines underline parts={[t("home.title1"), t("home.title2"), t("home.title3")]} />
        </h1>
        <p>{t("home.lead")}</p>
      </div>
      {villa && price && (
        <Link className="vk-hero-card" href={villa.href}>
          <span>
            <b>{i18n.villa(villa.name)}</b>
            <small>
              {t("home.heroCard", { place: i18n.place("Pokhara"), price: price.amount, per: price.perNight })}
            </small>
          </span>
          <i><Icon name="arrow" size={18} strokeWidth={1.8} /></i>
        </Link>
      )}
    </section>
  );
}
