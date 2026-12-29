"use client";

import { useI18n } from "@/lib/i18n/PreferencesProvider";
import HostField from "../HostField";
import FormSection, { SectionProps } from "./FormSection";

export default function ContactSection({ draft, change, problems }: SectionProps) {
  const { t } = useI18n();
  return (
    <FormSection name="contact" title={t("form.contact")} text={t("form.contactText")}>
      <div className="vk-inputs">
        <HostField
          id="form-hostName"
          label={t("form.hostName")}
          inputMode="text"
          autoComplete="name"
          maxLength={100}
          value={draft.hostName}
          problem={problems.hostName}
          onChange={(event) => change({ hostName: event.target.value })}
        />
        <HostField
          id="form-hostPhone"
          type="tel"
          label={t("form.hostPhone")}
          inputMode="tel"
          autoComplete="tel"
          maxLength={20}
          value={draft.hostPhone}
          problem={problems.hostPhone}
          onChange={(event) => change({ hostPhone: event.target.value })}
        />
      </div>
    </FormSection>
  );
}
