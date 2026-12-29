import type { Villa } from "@/lib/api/villas-api";
import { getI18n } from "@/lib/i18n/server";

export default async function BeforeYouBook({ villa }: { villa: Villa }) {
  const { t, time, money, number, content } = await getI18n();
  const { advanceAmount, advancePercent, refundDays } = villa.terms ?? {};

  const first = advanceAmount
    ? t("villa.payNowAmount", { amount: money(advanceAmount) })
    : advancePercent === 100
      ? t("villa.payNowAll")
      : advancePercent
        ? t("villa.payNowText", { share: `${number(advancePercent)}%` })
        : t("villa.payNowAsk");
  const paying: [string, string][] = [[t("villa.payNow"), first]];
  if (refundDays !== undefined && advancePercent !== 100) {
    paying.push([t("villa.payLater"), `${t("villa.payLaterText", { n: refundDays })}. ${t("villa.payLate")}`]);
  }
  paying.push([t("villa.cancel"), refundDays === undefined ? t("villa.cancelAsk") : t("villa.cancelText", { n: refundDays })]);

  const columns: { title: string; rows: [string, string][] }[] = [
    {
      title: t("villa.arriving"),
      rows: [
        [t("search.checkIn"), villa.checkIn ? t("villa.fromTime", { time: time(villa.checkIn) }) : t("villa.askHost")],
        [t("search.checkOut"), villa.checkOut ? t("villa.byTime", { time: time(villa.checkOut) }) : t("villa.askHost")],
      ],
    },
    { title: t("villa.paying"), rows: paying },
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
