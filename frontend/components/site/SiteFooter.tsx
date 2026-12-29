import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import Logo from "./Logo";

export default async function SiteFooter() {
  const { t } = await getI18n();
  const columns = [
    { title: t("footer.stay"), links: [["/villas", t("footer.allVillas")], ["/#places", t("nav.places")]] },
    { title: t("footer.help"), links: [["/#how", t("nav.how")], ["/terms", t("terms.title")], ["/privacy", t("privacy.title")]] },
    {
      title: t("footer.account"),
      links: [["/trips", t("nav.trips")], ["/login", t("nav.login")], ["/signup", t("footer.signup")]],
    },
    { title: t("footer.hosts"), links: [["/list-your-villa", t("footer.list")], ["/login?next=/host", t("footer.hostLogin")]] },
  ];
  return (
    <footer className="vk-footer">
      <div className="vk-footer-top">
        <div className="vk-footer-brand">
          <Logo />
          <p>{t("footer.khoj")}</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <b>{column.title}</b>
            {column.links.map(([href, label]) => (
              <Link key={href} href={href}>{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <p className="vk-footer-credit">{t("footer.credit")}</p>
    </footer>
  );
}
