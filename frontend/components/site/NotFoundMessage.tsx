import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFoundMessage() {
  const { t } = await getI18n();
  return (
    <section className="vk-message">
      <h1>{t("notFound.title")}</h1>
      <p>{t("notFound.text")}</p>
      <Link className="vk-pill vk-pill-red" href="/villas">{t("common.allVillas")}</Link>
    </section>
  );
}
