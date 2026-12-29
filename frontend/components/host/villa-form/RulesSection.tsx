"use client";

import Icon from "@/components/site/Icon";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { RULES } from "@/lib/listing";
import { describedBy, FieldBox } from "../HostField";
import FormSection, { SectionProps } from "./FormSection";

const TIMES = {
  checkIn: ["12:00", "13:00", "14:00", "15:00", "16:00"],
  checkOut: ["10:00", "11:00", "12:00"],
};
const WORDS = {
  children: ["form.children", "form.childrenText"],
  pets: ["form.pets", "form.petsText"],
  smoking: ["form.smoking", "form.smokingText"],
  parties: ["form.parties", "form.partiesText"],
} as const;

export default function RulesSection({ draft, change, problems }: SectionProps) {
  const { t, time } = useI18n();
  const { rules } = draft;

  const timeField = (name: "checkIn" | "checkOut", label: string) => {
    const box = { id: `form-${name}`, label };
    const value = draft[name];
    const times = !value || TIMES[name].includes(value) ? TIMES[name] : [...TIMES[name], value].sort();
    return (
      <FieldBox {...box}>
        <span className="vk-select">
          <select {...describedBy(box)} value={value} onChange={(event) => change({ [name]: event.target.value })}>
            {!value && <option value="">{t("form.timeUnset")}</option>}
            {times.map((one) => <option key={one} value={one}>{time(one)}</option>)}
          </select>
          <Icon name="down" size={20} />
        </span>
      </FieldBox>
    );
  };
  const others = { id: "form-otherRules", label: t("form.otherRules"), note: t("form.otherRulesNote"), problem: problems.otherRules };

  return (
    <FormSection name="rules" title={t("villa.rules")}>
      <div className="vk-form-fields">
        <div className="vk-inputs">
          {timeField("checkIn", t("form.checkIn"))}
          {timeField("checkOut", t("form.checkOut"))}
        </div>
        {rules && (
          <ul className="vk-form-rules">
            {RULES.map((rule) => {
              const [label, text] = WORDS[rule];
              return (
                <li key={rule}>
                  <label>
                    <span><b>{t(label)}</b><span id={`form-${rule}-text`}>{t(text)}</span></span>
                    <input
                      type="checkbox"
                      role="switch"
                      className="vk-switch"
                      aria-label={t(label)}
                      aria-describedby={`form-${rule}-text`}
                      checked={rules[rule]}
                      onChange={(event) => change({ rules: { ...rules, [rule]: event.target.checked } })}
                    />
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <FieldBox {...others}>
          <textarea {...describedBy(others)} rows={3} value={draft.otherRules} onChange={(event) => change({ otherRules: event.target.value })} />
        </FieldBox>
      </div>
    </FormSection>
  );
}
