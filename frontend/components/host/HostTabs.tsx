"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import GlideMark from "@/components/site/GlideMark";
import Icon from "@/components/site/Icon";
import { useAuth } from "@/lib/contexts/AuthContext";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { useGoing } from "@/lib/page-motion";

const TABS = [
  { href: "/host", icon: "sun", label: "host.today" },
  { href: "/host/requests", icon: "message", label: "host.requests" },
  { href: "/host/calendar", icon: "calendar", label: "host.calendar" },
  { href: "/host/villa", icon: "cat-cozy", label: "host.villa" },
  { href: "/host/earnings", icon: "wallet", label: "host.earnings" },
] as const;

export default function HostTabs({ isHost, waiting }: { isHost: boolean; waiting: number }) {
  const { t, number } = useI18n();
  const { logout } = useAuth();
  const address = usePathname();
  const going = useGoing();
  const pathname = going?.inside ? going.path : address; // the marker leaves at once
  const isCurrent = (href: string) => 
    href === "/host" ? pathname === href : pathname.startsWith(href) || (href === "/host/villa" && pathname === "/host/listing");
  const row = useRef<HTMLElement>(null);

  // On phones the row is wider than the screen.
  useEffect(() => {
    const tab = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (tab) row.current!.scrollLeft = tab.offsetLeft - (row.current!.clientWidth - tab.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav ref={row} className="vk-host-tabs" aria-label={t("host.pages")}>
      {TABS.filter(({ href }) => isHost || href === "/host/villa").map(({ href, icon, label }) => (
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
      <GlideMark at={pathname} on="[aria-current]" />
    </nav>
  );
}
