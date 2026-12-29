"use client";

import { ComponentProps, useState } from "react";
import Icon from "@/components/site/Icon";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { PASSWORD_RULES } from "@/lib/validations/auth-schemas";
import AuthField from "./AuthField";

type Props = Omit<ComponentProps<typeof AuthField>, "type" | "placeholder" | "autoComplete" | "children">;

/** A password field that ticks off what a new password needs while it is typed. */
export default function NewPasswordField(props: Props) {
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  return (
    <AuthField
      {...props}
      type="password"
      placeholder={t("auth.newPasswordHint")}
      autoComplete="new-password"
      onType={(value) => {
        setPassword(value);
        props.onType(value);
      }}
    >
      <ul className="vk-auth-rules" aria-label={t("auth.rules")}>
        {PASSWORD_RULES.map(({ key, test }) => {
          const met = test(password);
          return (
            <li key={key} className={met ? "vk-auth-met" : undefined}>
              <i>{met && <Icon name="tick" size={12} strokeWidth={3} />}</i>
              <span className="vk-unseen">{t(met ? "auth.rule.met" : "auth.rule.open")} </span>
              {t(key)}
            </li>
          );
        })}
      </ul>
    </AuthField>
  );
}
