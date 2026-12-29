import Icon, { IconName } from "@/components/site/Icon";
import type { Villa } from "@/lib/api/villas-api";
import type { MessageKey } from "@/lib/i18n/messages";
import { getI18n } from "@/lib/i18n/server";

type Group = "outside" | "inside" | "kitchen" | "safety";

const GROUPS: { key: Group; icon: IconName; title: MessageKey }[] = [
  { key: "outside", icon: "pool", title: "villa.outside" },
  { key: "inside", icon: "sofa", title: "villa.inside" },
  { key: "kitchen", icon: "pot", title: "villa.kitchen" },
  { key: "safety", icon: "shield", title: "villa.safety" },
];

/** The API has one flat list, so the words decide. The first match wins, and the rest is inside. */
const WORDS: [Group, RegExp][] = [
  ["safety", /security|guard|extinguisher|first aid|caretaker|backup power|cctv|hosts? live|smoke alarm/i],
  ["kitchen", /kitchen|stove|fridge|oven|microwave|cooker|steamer|utensil|spices|water purifier|breakfast|dinner|tea and|tea,|coffee|cook\b/i],
  ["outside", /pool|deck|garden|terrace|barbecue|bbq|fire ?pit|bonfire|campfire|fire area|parking|view|jacuzzi|badminton|balcon|outdoor|outside|yard|hammock/i],
];

const groupOf = (amenity: string): Group => WORDS.find(([, words]) => words.test(amenity))?.[0] ?? "inside";

export default async function Amenities({ villa }: { villa: Villa }) {
  const { t, content } = await getI18n();
  if (!villa.amenities.length) return null;

  return (
    <section className="vk-villa-part">
      <h2>{t("villa.there")}</h2>
      <div className="vk-amenities">
        {GROUPS.map((group) => {
          const items = villa.amenities.filter((a) => groupOf(a) === group.key);
          if (!items.length) return null;
          return (
            <div key={group.key}>
              <i><Icon name={group.icon} /></i>
              <div>
                <h3>{t(group.title)}</h3>
                <ul>{items.map((item) => <li key={item}>{content(item)}</li>)}</ul>
              </div>
            </div>
          );
        })}
      </div>
      {Boolean(villa.notIncluded?.length) && (
        <div className="vk-not-included">
          <b>{t("villa.notIncluded")}</b>
          <ul>{villa.notIncluded!.map((item) => <li key={item}>{content(item)}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
