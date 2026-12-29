import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("privacy.title"), description: t("privacy.lead") };
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="privacy.title"
      lead="privacy.lead"
      parts={[
        { title: "privacy.keep", text: "privacy.keepText" },
        { title: "privacy.why", text: "privacy.whyText" },
        { title: "privacy.who", text: "privacy.whoText" },
        { title: "privacy.pay", text: "privacy.payText" },
        { title: "privacy.others", text: "privacy.othersText" },
        { title: "privacy.cookies", text: "privacy.cookiesText" },
        { title: "privacy.choices", text: "privacy.choicesText" },
      ]}
      other={{ href: "/terms", label: "privacy.other" }}
    />
  );
}
