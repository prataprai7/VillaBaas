import type { Villa } from "@/lib/api/villas-api";
import { getI18n } from "@/lib/i18n/server";
import { bedrooms, guestCount } from "@/lib/villas";

export default async function Overview({ villa }: { villa: Villa }) {
  const i18n = await getI18n();
  const { t, plural } = i18n;

  const facts: [string, string][] = [
    [guestCount(villa.guests, i18n), t("villa.atMost")],
    [bedrooms(villa.rooms, i18n), ""],
    ...(villa.beds ? [[plural("size.bed", "size.beds", villa.beds), ""] as [string, string]] : []),
    [plural("size.bathroom", "size.bathrooms", villa.baths), ""],
  ];
  if (villa.breakfastIncluded && villa.dinnerIncluded) facts.push([t("villa.twoMeals"), t("villa.twoMealsText")]);
  else if (villa.breakfastIncluded) facts.push([t("villa.breakfast"), t("villa.included")]);
  else if (villa.dinnerIncluded) facts.push([t("villa.dinner"), t("villa.included")]);

  return (
    <section className="vk-villa-part vk-villa-first">
      <h2>{t("villa.whole")}</h2>
      <p className="vk-lead">{i18n.content(villa.description)}</p>
      <ul className="vk-facts">
        {facts.map(([fact, detail]) => (
          <li key={fact}>
            <strong>{fact}</strong>
            {detail && <span>{detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
