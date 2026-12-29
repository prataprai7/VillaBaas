import { getI18n } from "@/lib/i18n/server";

export default async function Steps() {
  const { t, number } = await getI18n();
  const steps = [
    [t("home.step1"), t("home.step1Text")],
    [t("home.step2"), t("home.step2Text")],
    [t("home.step3"), t("home.step3Text")],
  ];
  return (
    <section id="how" className="vk-section">
      <div className="vk-section-head"><h2>{t("home.how")}</h2></div>
      <ol className="vk-steps">
        {steps.map(([title, text], i) => (
          <li key={title}>
            <i aria-hidden="true">{number(i + 1)}</i>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
