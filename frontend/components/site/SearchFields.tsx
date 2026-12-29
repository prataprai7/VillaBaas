"use client";

import { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { PLACES, PlaceKey } from "@/lib/villas";
import Icon, { IconName } from "./Icon";
import Popover from "./Popover";

interface FieldProps {
  icon: IconName;
  label: string;
  value: string;
  isSet: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wide?: boolean;
  align?: "left" | "right";
  children: ReactNode;
}

/** One part of a search bar: its name, what is chosen, and a panel to change it. */
export function SearchField({ icon, label, value, isSet, children, ...popover }: FieldProps) {
  return (
    <Popover
      {...popover}
      label={label}
      buttonClassName={`vk-field${isSet ? " vk-field-set" : ""}`}
      button={
        <>
          <Icon name={icon} />
          <span>
            <b>{label}</b>
            <span>{value}</span>
          </span>
        </>
      }
    >
      {children}
    </Popover>
  );
}

interface OptionsProps<T extends string> {
  options: { value: T; label: string; detail?: string }[];
  selected: T;
  onSelect: (value: T) => void;
}

export function Options<T extends string>({ options, selected, onSelect }: OptionsProps<T>) {
  return (
    <div className="vk-options">
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === selected} onClick={() => onSelect(option.value)}>
          <span>{option.label}</span>
          {option.detail && <small>{option.detail}</small>}
        </button>
      ))}
    </div>
  );
}

export function PlaceOptions({ selected, onSelect }: { selected: PlaceKey | ""; onSelect: (place: PlaceKey | "") => void }) {
  const i18n = useI18n();
  return (
    <Options<PlaceKey | "">
      selected={selected}
      onSelect={onSelect}
      options={[
        { value: "", label: i18n.t("search.anywhere") },
        ...PLACES.map((p) => ({ value: p.key, label: i18n.place(p.name), detail: i18n.t(`place.${p.key}`) })),
      ]}
    />
  );
}
