import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("terms.title"), description: t("terms.lead") };
}

export default function TermsPage() {
  return (
    <LegalPage
      title="terms.title"
      lead="terms.lead"
      parts={[
        { title: "terms.account", text: "terms.accountText" },
        { title: "terms.request", text: "terms.requestText" },
        { title: "terms.pay", text: "terms.payText" },
        { title: "terms.change", text: "terms.changeText" },
        { title: "terms.stay", text: "terms.stayText" },
      ]}
      other={{ href: "/privacy", label: "terms.other" }}
    />
  );
}
