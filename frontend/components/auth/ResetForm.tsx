"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/site/Icon";
import { resetPasswordAction } from "@/lib/actions/auth-action";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { ResetPasswordSchema } from "@/lib/validations/auth-schemas";
import AuthMessage from "./AuthMessage";
import AuthSubmit from "./AuthSubmit";
import NewPasswordField from "./NewPasswordField";
import { useAuthForm } from "./use-auth-form";

export default function ResetForm({ token }: { token: string }) {
  const { t } = useI18n();
  const [saved, setSaved] = useState(false);
  const { form, field, failure, busy } = useAuthForm(
    ResetPasswordSchema,
    (values) => resetPasswordAction(token, values),
    () => setSaved(true)
  );

  if (saved) {
    return (
      <AuthMessage icon="tick" title={t("reset.done")}>
        <p>{t("reset.doneText")}</p>
        <Link className="vk-pill vk-pill-red vk-auth-go" href="/login">
          {t("login.go")}
          <Icon name="arrow" size={18} strokeWidth={1.8} />
        </Link>
      </AuthMessage>
    );
  }
  return (
    <>
      <p className="vk-auth-lead">{t("reset.lead")}</p>
      <form {...form}>
        <NewPasswordField {...field("password")} label={t("reset.password")} />
        {failure && (
          <div className="vk-auth-failure" role="alert">
            <p>{t(failure)}</p>
            {failure === "auth.linkOld" && <Link className="vk-auth-link" href="/forgot-password">{t("reset.newLink")}</Link>}
          </div>
        )}
        <AuthSubmit busy={busy} label={t("reset.go")} busyLabel={t("reset.going")} />
      </form>
    </>
  );
}
