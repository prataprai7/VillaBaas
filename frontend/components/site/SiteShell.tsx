import { Inter, Mukta } from "next/font/google";
import type { ReactNode } from "react";
import AssistantWidget from "@/components/AssistantWidget";
import { PreferencesProvider } from "@/lib/i18n/PreferencesProvider";
import { getI18n, getPreferences } from "@/lib/i18n/server";
import Motion from "./Motion";
import PageMotion from "./PageMotion";
import Shake from "./Shake";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import "./site.css";
import "./motion.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mukta = Mukta({ subsets: ["devanagari"], weight: ["400", "500", "600"], variable: "--font-mukta", display: "swap", preload: false });

/** Header, footer, language and look around every public page. */
export default async function SiteShell({ children }: { children: ReactNode }) {
  const { lang, theme } = await getPreferences();
  const { t } = await getI18n();
  return (
    <PreferencesProvider lang={lang} initialTheme={theme} className={`vk ${inter.variable} ${mukta.variable}`}>
      <a className="vk-skip" href="#content">{t("nav.skip")}</a>
      <SiteHeader />
      <main id="content">{children}</main>
      <SiteFooter />
      <AssistantWidget />
      <Motion />
      <Shake />
      <PageMotion />
    </PreferencesProvider>
  );
}
