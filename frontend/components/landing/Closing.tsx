import Link from "next/link";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import Words from "@/components/site/Words";
import { getI18n } from "@/lib/i18n/server";

export default async function Closing() {
  const { t } = await getI18n();
  return (
    <section className="vk-closing">
      <div className="vk-closing-head">
        <h2><Words underline parts={t("home.everyone").split(" ")} /></h2>
        <Link className="vk-pill vk-pill-red" href="/villas">
          {t("common.findVilla")}
          <Icon name="arrow" size={18} strokeWidth={1.8} />
        </Link>
      </div>
      <div className="vk-closing-photo">
        <Photo src="/landing/closing.jpg" alt={t("home.closingAlt")} sizes="100vw" />
      </div>
    </section>
  );
}
