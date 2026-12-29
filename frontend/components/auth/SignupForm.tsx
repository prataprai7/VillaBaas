"use client";

import { registerAction } from "@/lib/actions/auth-action";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { RegisterSchema } from "@/lib/validations/auth-schemas";
import AuthField from "./AuthField";
import AuthSubmit from "./AuthSubmit";
import NewPasswordField from "./NewPasswordField";
import { useAuthForm } from "./use-auth-form";
import { useEnter } from "./use-enter";

export default function SignupForm({ next }: { next: string | null }) {
  const { t } = useI18n();
  const { form, field, failure, busy, isDone } = useAuthForm(RegisterSchema, (values) => registerAction(values, next), useEnter());

  // A new tab, so that what is typed stays.
  const legal = (href: string, label: string) => (
    <a className="vk-auth-link" href={href} target="_blank">
      {label}
      <span className="vk-unseen"> ({t("signup.newTab")})</span>
    </a>
  );

  return (
    <form {...form}>
      <AuthField {...field("name")} label={t("signup.name")} placeholder={t("signup.nameHint")} autoComplete="name" />
      <AuthField {...field("email")} type="email" label={t("auth.email")} placeholder={t("auth.emailHint")} autoComplete="email" />
      <NewPasswordField {...field("password")} label={t("auth.password")} />
      {failure && <p className="vk-auth-failure" role="alert">{t(failure)}</p>}
      <AuthSubmit busy={busy} done={isDone} label={t("signup.go")} busyLabel={t("signup.going")} />
      <p className="vk-auth-agree">
        {t("signup.agree")} {legal("/terms", t("signup.terms"))} {t("signup.and")} {legal("/privacy", t("signup.privacy"))}
      </p>
    </form>
  );
}
