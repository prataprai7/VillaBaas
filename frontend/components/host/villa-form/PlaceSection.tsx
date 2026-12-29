"use client";

import Icon from "@/components/site/Icon";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { MAX_DESCRIPTION, OTHER_PLACE } from "@/lib/listing";
import { PLACES } from "@/lib/villas";
import HostField, { describedBy, FieldBox } from "../HostField";
import FormSection, { SectionProps } from "./FormSection";

/** Name, place and what it is like. The name and the place of a villa on the site stay as the team checked them. */
export default function PlaceSection({ draft, change, problems, isNew }: SectionProps) {
  const i18n = useI18n();
  const { t } = i18n;
  const left = MAX_DESCRIPTION - draft.description.trim().length;
  const place = { id: "form-place", label: t("form.place"), problem: problems.place };
  const about = {
    id: "form-description",
    label: t("form.about"),
    note: left < 0 ? t("form.over", { n: -left }) : t("form.left", { n: left }),
    problem: problems.description,
  };

  return (
    <FormSection name="name" title={isNew ? t("form.name") : t("form.aboutLive")}>
      <div className="vk-form-fields">
        {isNew ? (
          <>
            <HostField
              id="form-name-text"
              label={t("form.villaName")}
              inputMode="text"
              maxLength={80}
              placeholder={t("form.villaNameHint")}
              value={draft.name}
              problem={problems.name}
              onChange={(event) => change({ name: event.target.value })}
            />
            <div className="vk-inputs">
              <FieldBox {...place}>
                <span className="vk-select">
                  <select {...describedBy(place)} value={draft.place} onChange={(event) => change({ place: event.target.value })}>
                    <option value="" disabled>{t("form.placeChoose")}</option>
                    {PLACES.map(({ key, name }) => <option key={key} value={key}>{i18n.place(name)}</option>)}
                    <option value={OTHER_PLACE}>{t("form.placeOther")}</option>
                  </select>
                  <Icon name="down" size={20} />
                </span>
              </FieldBox>
              <HostField
                id="form-area"
                label={t("form.area")}
                inputMode="text"
                maxLength={80}
                placeholder={t("form.areaHint")}
                value={draft.area}
                problem={problems.area}
                onChange={(event) => change({ area: event.target.value })}
              />
            </div>
          </>
        ) : (
          <div className="vk-form-locked">
            <dl>
              <div><dt>{t("form.villaName")}</dt><dd>{i18n.villa(draft.name)}</dd></div>
              <div><dt>{t("form.place")}</dt><dd>{i18n.place(draft.area)}</dd></div>
            </dl>
            <p className="vk-note">{t("edit.locked")}</p>
          </div>
        )}
        <HostField
          id="form-exactAddress"
          label={t("form.address")}
          inputMode="text"
          autoComplete="street-address"
          maxLength={200}
          placeholder={t("form.addressHint")}
          note={t("form.addressNote")}
          value={draft.exactAddress}
          problem={problems.exactAddress}
          onChange={(event) => change({ exactAddress: event.target.value })}
        />
        <FieldBox {...about}>
          <textarea
            {...describedBy(about)}
            rows={4}
            placeholder={t("form.aboutHint")}
            value={draft.description}
            onChange={(event) => change({ description: event.target.value })}
          />
        </FieldBox>
      </div>
    </FormSection>
  );
}
