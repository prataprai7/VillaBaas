import type { Metadata } from "next";
import Link from "next/link";
import AuthPage from "@/components/auth/AuthPage";
import LoginForm from "@/components/auth/LoginForm";
import { reasonToLogIn, skipIfLoggedIn } from "@/lib/api/auth-server";
import { getI18n } from "@/lib/i18n/server";
import { safeNext, withNext } from "@/lib/next-path";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("login.meta"), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  await skipIfLoggedIn(next);
  const i18n = await getI18n();
  const { t } = i18n;
  return (
    <AuthPage
      photo="pipal"
      title={t("login.title")}
      reason={await reasonToLogIn(next, "login.toBook", i18n)}
      lead={<>{t("login.new")} <Link className="vk-auth-link" href={withNext("/signup", next)}>{t("login.toSignup")}</Link></>}
    >
      <LoginForm next={next} />
    </AuthPage>
  );
}
