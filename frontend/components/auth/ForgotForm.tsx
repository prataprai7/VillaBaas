"use client";

import Link from "next/link";
import { useState } from "react";
import { forgotPasswordAction } from "@/lib/actions/auth-action";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { withNext } from "@/lib/next-path";
import { ForgotPasswordSchema } from "@/lib/validations/auth-schemas";
import AuthField from "./AuthField";
import AuthMessage from "./AuthMessage";
import AuthSubmit from "./AuthSubmit";
import { useAuthForm } from "./use-auth-form";

export default function ForgotForm({ next }: { next: string | null }) {
  const { t } = useI18n();
  const [sentTo, setSentTo] = useState("");
  const { form, field, failure, busy } = useAuthForm(ForgotPasswordSchema, forgotPasswordAction, (_, { email }) =>
    setSentTo(email.trim())
  );
  const back = <Link className="vk-auth-link" href={withNext("/login", next)}>{t("forgot.back")}</Link>;

  if (sentTo) {
    return (
      <AuthMessage icon="mail" title={t("forgot.sent")}>
        <p>{t("forgot.sentText", { email: sentTo })}</p>
        <p>{t("forgot.nothing")}</p>
        <div className="vk-auth-row">
          {back}
          <button type="button" className="vk-auth-link" onClick={() => setSentTo("")}>{t("forgot.again")}</button>
        </div>
      </AuthMessage>
    );
  }
  return (
    <>
      <p className="vk-auth-lead">{t("forgot.lead")}</p>
      <form {...form}>
        <AuthField {...field("email")} type="email" label={t("auth.email")} placeholder={t("auth.emailHint")} autoComplete="email" />
        {failure && <p className="vk-auth-failure" role="alert">{t(failure)}</p>}
        <AuthSubmit busy={busy} label={t("forgot.go")} busyLabel={t("forgot.going")} />
      </form>
      <p className="vk-auth-back">{back}</p>
    </>
  );
}
