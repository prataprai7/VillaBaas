"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/site/Icon";
import { useAuth } from "@/lib/contexts/AuthContext";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

const TABS = [
  { href: "/host", icon: "sun", label: "host.today" },
  { href: "/host/requests", icon: "message", label: "host.requests" },
  { href: "/host/calendar", icon: "calendar", label: "host.calendar" },
] as const;

export default function HostTabs({ waiting }: { waiting: number }) {
  const { t, number } = useI18n();
  const { logout } = useAuth();
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/host" ? pathname === href : pathname.startsWith(href));

  return (
    <nav className="vk-host-tabs" aria-label={t("host.pages")}>
      {TABS.map(({ href, icon, label }) => (
        <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}>
          <Icon name={icon} size={20} />
          {t(label)}
          {href === "/host/requests" && waiting > 0 && (
            <>
              <i aria-hidden="true">{number(waiting)}</i>
              <span className="vk-only-read">{t("host.waitingCount", { n: waiting })}</span>
            </>
          )}
        </Link>
      ))}
      <button type="button" onClick={logout}>
        <Icon name="log-out" size={20} />
        {t("nav.logout")}
      </button>
    </nav>
  );
}
