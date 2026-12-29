import type { Metadata } from "next";
import AuthPage from "@/components/auth/AuthPage";
import ResetForm from "@/components/auth/ResetForm";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  // The address holds a secret, so no other site may learn it.
  return { title: t("reset.title"), robots: { index: false }, referrer: "no-referrer" };
}

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, { t }] = await Promise.all([params, getI18n()]);
  return (
    <AuthPage photo="pipal" title={t("reset.title")}>
      <ResetForm token={token} />
    </AuthPage>
  );
}
