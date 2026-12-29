import type { Metadata } from "next";
import AuthPage from "@/components/auth/AuthPage";
import ForgotForm from "@/components/auth/ForgotForm";
import { getI18n } from "@/lib/i18n/server";
import { safeNext } from "@/lib/next-path";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("forgot.title"), robots: { index: false } };
}

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const [{ next }, { t }] = await Promise.all([searchParams, getI18n()]);
  return (
    <AuthPage photo="pipal" title={t("forgot.title")}>
      <ForgotForm next={safeNext(next)} />
    </AuthPage>
  );
}
