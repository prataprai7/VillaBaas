"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import Photo from "@/components/site/Photo";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { useGlide } from "@/lib/motion";
import { bedrooms, describePrice, guestCount, VillaSummary } from "@/lib/villas";

const GROUPS = [2, 4, 7, 10, 18];
const PICKS = ["dollu-villa-phase-1", "sarathi-villa", "pahad-farmhouse", "bougainvillea-cottage", "pipal-tree-mountain-villa"];

export default function FindOneThatFits({ villas }: { villas: VillaSummary[] }) {
  const i18n = useI18n();
  const { t } = i18n;
  const [group, setGroup] = useState(7);
  const listRef = useRef<HTMLUListElement>(null);

  const picks = PICKS.flatMap((slug) => villas.filter((v) => v.slug === slug));
  const five = [...picks, ...villas.filter((v) => !picks.includes(v))].slice(0, 5);
  // Villas with room for everyone move to the top.
  const shown = [...five.filter((v) => v.guests >= group), ...five.filter((v) => v.guests < group)];
  useGlide(listRef, shown.map((v) => v.id).join());

  const count = shown.filter((v) => v.guests >= group).length;
  const total = shown.length;
  const result =
    count === total
      ? t("home.fitAll", { total, n: group })
      : count === 1
        ? t("home.fitOne", { total, n: group })
        : t("home.fitSome", { count, total, n: group });

  return (
    <section className="vk-section vk-section-white">
      <div className="vk-section-head">
        <div>
          <h2>{t("home.fits")}</h2>
          <p aria-live="polite">{t("home.howMany")} {result}</p>
        </div>
        <div className="vk-group-size" role="group" aria-label={t("home.groupSize")}>
          <i className="vk-group-thumb" style={{ translate: `calc(${GROUPS.indexOf(group)} * (100% + 4px))` }} aria-hidden="true" />
          {GROUPS.map((size) => (
            <button key={size} type="button" aria-pressed={size === group} onClick={() => setGroup(size)}>
              {i18n.number(size)}
            </button>
          ))}
        </div>
      </div>
      <ul className="vk-rows" ref={listRef}>
        {shown.map((villa) => {
          const fits = villa.guests >= group;
          const price = describePrice(villa, i18n);
          return (
            <li key={villa.id} className={fits ? undefined : "vk-row-small"}>
              <div className="vk-row-photo"><Photo src={villa.img} alt="" sizes="150px" /></div>
              <div className="vk-row-name">
                <h3>{i18n.villa(villa.name)}</h3>
                <p>
                  {i18n.place(villa.area)}.{" "}
                  {t("home.upTo", { guests: guestCount(villa.guests, i18n), bedrooms: bedrooms(villa.rooms, i18n) })}
                </p>
              </div>
              <div className="vk-row-price">
                <b>{price.amount}</b>
                <p>{price.who}</p>
              </div>
              {fits ? (
                <Link
                  className="vk-pill vk-pill-green"
                  href={`${villa.href}?guests=${group}#dates`}
                  aria-label={`${t("home.checkDates")}, ${i18n.villa(villa.name)}`}
                >
                  {t("home.checkDates")}
                </Link>
              ) : (
                <span className="vk-pill">{t("size.sleeps", { n: villa.guests })}</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="vk-note">{t("home.startingPrices")}</p>
    </section>
  );
}
