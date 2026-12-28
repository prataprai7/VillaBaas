import type { Villa } from "@/lib/api/villas-api";
import { getI18n } from "@/lib/i18n/server";

export default async function BeforeYouBook({ villa }: { villa: Villa }) {
  const { t, time, content } = await getI18n();
  const columns: { title: string; rows: [string, string][] }[] = [
    {
      title: t("villa.arriving"),
      rows: [
        [t("search.checkIn"), villa.checkIn ? t("villa.fromTime", { time: time(villa.checkIn) }) : t("villa.askHost")],
        [t("search.checkOut"), villa.checkOut ? t("villa.byTime", { time: time(villa.checkOut) }) : t("villa.askHost")],
      ],
    },
    {
      title: t("villa.paying"),
      rows: [
        [t("villa.payNow"), t("villa.payNowText")],
        [t("villa.payLater"), t("villa.payLaterText")],
        [t("villa.cancel"), t("villa.cancelText")],
      ],
    },
  ];
  return (
    <section className="vk-section vk-section-white">
      <div className="vk-section-head"><h2>{t("villa.before")}</h2></div>
      <div className="vk-before">
        {villa.houseRules.length > 0 && (
          <div>
            <h3>{t("villa.rules")}</h3>
            <ul>{villa.houseRules.map((rule) => <li key={rule}>{content(rule)}</li>)}</ul>
          </div>
        )}
        {columns.map((column) => (
          <div key={column.title}>
            <h3>{column.title}</h3>
            <dl>
              {column.rows.map(([label, text]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
