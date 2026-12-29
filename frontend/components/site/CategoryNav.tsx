"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { writeSearch } from "@/lib/search-query";
import { CATEGORIES, Category, categoryLabel } from "@/lib/villas";
import GlideMark from "./GlideMark";
import Icon, { IconName } from "./Icon";
import { nth } from "./Words";

const ICONS: Record<Category, IconName> = {
  all: "cat-all",
  pool: "pool",
  mtn: "cat-mtn",
  afr: "cat-afr",
  tree: "cat-tree",
  fam: "cat-fam",
  city: "cat-city",
  cozy: "cat-cozy",
};

interface Props {
  selected: Category;
  /** Without this, each kind is a link to the villas page. */
  onSelect?: (category: Category) => void;
}

export default function CategoryNav({ selected, onSelect }: Props) {
  const { t } = useI18n();
  return (
    <nav className="vk-kinds" aria-label={t("cat.label")}>
      {CATEGORIES.map((category, i) => {
        const content = (
          <span>
            <Icon name={ICONS[category]} size={21} />
            {t(categoryLabel(category))}
          </span>
        );
        const className = `vk-kind${category === selected ? " vk-kind-on" : ""}`;
        return onSelect ? (
          <button key={category} type="button" className={className} style={nth(i)} aria-pressed={category === selected} onClick={() => onSelect(category)}>
            {content}
          </button>
        ) : (
          <Link key={category} className={className} style={nth(i)} href={`/villas${writeSearch({ category })}`}>
            {content}
          </Link>
        );
      })}
      <GlideMark at={selected} on=".vk-kind-on" />
    </nav>
  );
}
