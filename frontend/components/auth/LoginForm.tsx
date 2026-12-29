"use client";

import Link from "next/link";
import Icon from "@/components/site/Icon";
import { loginAction } from "@/lib/actions/auth-action";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { withNext } from "@/lib/next-path";
import { LoginSchema } from "@/lib/validations/auth-schemas";
import AuthField from "./AuthField";
import AuthSubmit from "./AuthSubmit";
import { useAuthForm } from "./use-auth-form";
import { useEnter } from "./use-enter";

export default function LoginForm({ next }: { next: string | null }) {
  const { t } = useI18n();
  const { form, field, failure, busy, isDone } = useAuthForm(
    LoginSchema,
    ({ email, password, keep }) => loginAction({ email, password }, keep === "on", next),
    useEnter()
  );

  return (
    <form {...form}>
      <AuthField {...field("email")} type="email" label={t("auth.email")} placeholder={t("auth.emailHint")} autoComplete="email" />
      <AuthField {...field("password")} type="password" label={t("auth.password")} placeholder={t("login.passwordHint")} autoComplete="current-password" />
      <div className="vk-auth-row">
        <label className="vk-auth-check">
          <input type="checkbox" name="keep" />
          <i><Icon name="tick" size={16} strokeWidth={3} /></i>
          {t("login.keep")}
        </label>
        <Link className="vk-auth-link" href={withNext("/forgot-password", next)}>{t("login.forgot")}</Link>
      </div>
      {failure && <p className="vk-auth-failure" role="alert">{t(failure)}</p>}
      <AuthSubmit busy={busy} done={isDone} label={t("login.go")} busyLabel={t("login.going")} />
    </form>
  );
}
