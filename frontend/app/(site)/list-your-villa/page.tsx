import type { Metadata } from "next";
import Link from "next/link";
import EarnCalculator from "@/components/list/EarnCalculator";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import Words from "@/components/site/Words";
import { FEE_PERCENT } from "@/lib/fee";
import { getI18n } from "@/lib/i18n/server";
import { MIN_PHOTOS } from "@/lib/listing";
import "@/components/landing/landing.css";
import "@/components/booking/booking.css";
import "@/components/list/list.css";

const START = "/host/listing";
const EXAMPLE_PRICE = 74_500;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("owner.title"), description: t("owner.lead") };
}

export default async function ListYourVillaPage() {
  const i18n = await getI18n();
  const { t } = i18n;
  const steps = [
    [t("owner.step1When"), t("owner.step1"), t("owner.step1Text")],
    [t("owner.step2When"), t("owner.step2"), t("owner.step2Text")],
    [t("owner.step3When"), t("owner.step3"), t("owner.step3Text")],
    [t("owner.step4When"), t("owner.step4"), t("owner.step4Text", { fee: FEE_PERCENT })],
  ];
  const ready = [
    [t("owner.ready1", { n: MIN_PHOTOS }), t("owner.ready1Text")],
    [t("owner.ready2"), t("owner.ready2Text")],
    [t("owner.ready3"), t("owner.ready3Text")],
    [t("owner.ready4"), t("owner.ready4Text")],
  ];
  const questions = [
    [t("owner.q1"), t("owner.a1")],
    [t("owner.q2"), t("owner.a2")],
    [t("owner.q3"), t("owner.a3")],
    [t("owner.q4"), t("owner.a4")],
  ];
  const start = (
    <Link className="vk-pill vk-pill-red vk-list-go" href={START}>
      {t("owner.title")}
      <Icon name="arrow" size={18} strokeWidth={1.8} />
    </Link>
  );

  return (
    <>
      <section className="vk-hero vk-list-hero">
        <div className="vk-hero-photo">
          <Photo src="/landing/host-hero.jpg" alt={t("owner.heroAlt")} sizes="100vw" priority quality={82} />
        </div>
        <div className="vk-hero-text">
          <h1><Words lines parts={[t("owner.title")]} /></h1>
          <p>{t("owner.lead")}</p>
          {start}
          <p className="vk-list-login">
            {t("owner.already")} <Link className="vk-link" href="/login?next=/host">{t("owner.hostLogin")}</Link>
          </p>
        </div>
        <p className="vk-label vk-list-where"><b>{i18n.villa("Pahad Farmhouse")}</b>{t("owner.heroPlace")}</p>
      </section>

      <section className="vk-section vk-list-how">
        <div className="vk-places-photo">
          <Photo src="/landing/host-living.jpg" alt={t("owner.livingAlt")} sizes="(max-width: 960px) 100vw, 48vw" />
          <figure className="vk-list-ask" aria-label={t("owner.example")}>
            <figcaption>{t("owner.example")}</figcaption>
            <p className="vk-list-ask-head"><b>{t("owner.exampleTitle")}</b><span><Icon name="clock" size={18} />{t("host.hoursLeft", { n: 5 })}</span></p>
            <p>{t("owner.exampleText")}</p>
            <p className="vk-list-ask-pay"><span>{t("owner.examplePays")}</span><b>{i18n.money(EXAMPLE_PRICE)}</b></p>
          </figure>
        </div>
        <div>
          <h2>{t("owner.how")}</h2>
          <ol>
            {steps.map(([when, title, text]) => (
              <li key={title}>
                <span>{when}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="vk-section vk-list-calc">
        <EarnCalculator />
      </section>

      <section className="vk-section vk-list-two">
        <div>
          <h2>{t("owner.ready")}</h2>
          <dl>
            {ready.map(([what, text]) => (
              <div key={what}>
                <dt>{what}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2>{t("owner.ask")}</h2>
          {questions.map(([question, answer], i) => (
            <details key={question} open={i === 0} name="owners-ask">
              <summary>{question}<Icon name="down" size={22} /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="vk-closing vk-list-end">
        <div className="vk-closing-head">
          <h2><Words parts={t("owner.end").split(" ")} /></h2>
          {start}
        </div>
        <div className="vk-closing-photo">
          <Photo src="/landing/host-end.jpg" alt={t("owner.endAlt")} sizes="100vw" />
        </div>
      </section>
    </>
  );
}
