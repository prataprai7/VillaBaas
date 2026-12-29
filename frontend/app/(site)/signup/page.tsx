import type { Metadata } from "next";
import Link from "next/link";
import AuthPage from "@/components/auth/AuthPage";
import SignupForm from "@/components/auth/SignupForm";
import { reasonToLogIn, skipIfLoggedIn } from "@/lib/api/auth-server";
import { getI18n } from "@/lib/i18n/server";
import { safeNext, withNext } from "@/lib/next-path";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("signup.title"), robots: { index: false } };
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  await skipIfLoggedIn(next);
  const i18n = await getI18n();
  const { t } = i18n;
  return (
    <AuthPage
      photo="pahad"
      title={t("signup.title")}
      reason={await reasonToLogIn(next, "signup.toBook", i18n)}
      lead={<>{t("signup.have")} <Link className="vk-auth-link" href={withNext("/login", next)}>{t("nav.login")}</Link></>}
    >
      <SignupForm next={next} />
    </AuthPage>
  );
}
