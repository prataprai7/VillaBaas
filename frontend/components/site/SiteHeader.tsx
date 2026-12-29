"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/contexts/AuthContext";
import { usePreferences } from "@/lib/i18n/PreferencesProvider";
import { spreadFrom } from "@/lib/motion";
import { safeNext, withNext } from "@/lib/next-path";
import { useDismiss } from "@/lib/use-dismiss";
import GlideMark from "./GlideMark";
import Icon from "./Icon";
import Logo from "./Logo";

/** `path` is the page to show as open, if it isn't the one in the address yet. */
export default function SiteHeader({ path }: { path?: string }) {
  const address = usePathname();
  const pathname = path ?? address;
  const { i18n, theme, setLang, setTheme } = usePreferences();
  const { t, lang } = i18n;
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isHome = pathname === "/";

  useDismiss(menuRef, menuOpen, () => setMenuOpen(false));
  useEffect(() => setMenuOpen(false), [pathname]);

  const links = [
    { href: "/villas", label: t("nav.villas"), current: pathname.startsWith("/villas") },
    { href: "/#places", label: t("nav.places"), current: false },
    { href: "/#how", label: t("nav.how"), current: false },
  ];
  const account = user
    ? [
        ...(user.isHost ? [{ href: "/host", label: t("nav.hosting") }] : []),
        { href: "/trips", label: t("nav.trips") },
        { href: "/dashboard/profile", label: t("nav.profile") },
        ...(user.role === "admin" ? [{ href: "/admin", label: t("nav.admin") }] : []),
      ]
    : [{ href: withNext("/login", isHome ? null : safeNext(pathname)), label: t("nav.login") }];

  return (
    <header className={`vk-header${isHome ? " vk-header-home" : ""}`}>
      <Link className="vk-header-logo" href="/" aria-label={t("nav.home")}>
        <Logo />
      </Link>

      <nav className="vk-header-nav" aria-label={t("nav.main")}>
        {links.map((link) => (
          <Link key={link.href} href={link.href} aria-current={link.current ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
        <GlideMark at={`${pathname} ${lang}`} on="[aria-current]" />
      </nav>

      <div className="vk-header-actions">
        <button
          type="button"
          className="vk-lang"
          lang={lang === "ne" ? "en" : "ne"}
          onClick={() => setLang(lang === "ne" ? "en" : "ne")}
        >
          {lang === "ne" ? "English" : "नेपाली"}
        </button>
        <button
          type="button"
          className="vk-icon-button"
          aria-label={t(theme === "dark" ? "nav.light" : "nav.dark")}
          onClick={(event) => spreadFrom(event.currentTarget, () => setTheme(theme === "dark" ? "light" : "dark"))}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={22} />
        </button>
        <Link
          className="vk-header-login"
          href={account[0].href}
          aria-current={pathname.startsWith(account[0].href.split("?")[0]) ? "page" : undefined}
        >
          {account[0].label}
        </Link>
        <Link className={`vk-pill vk-header-find ${isHome ? "vk-pill-red" : "vk-pill-green"}`} href="/villas">
          {t("common.findVilla")}
        </Link>
        <div ref={menuRef} className={`vk-menu${user ? " vk-menu-user" : ""}`}>
          <button
            type="button"
            className="vk-icon-button vk-menu-button"
            aria-label={user ? t("nav.account") : t("nav.menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="vk-menu-lines"><Icon name={menuOpen ? "close" : "menu"} /></span>
            {user && <span className="vk-initials">{user.firstName?.[0]}{user.lastName?.[0]}</span>}
          </button>
          {menuOpen && (
            <div className="vk-menu-panel">
              <div className="vk-menu-pages">
                {links.map((link) => (
                  <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</Link>
                ))}
              </div>
              {account.map((link) => (
                <Link key={link.href} href={link.href}>{link.label}</Link>
              ))}
              {user && <button type="button" onClick={logout}>{t("nav.logout")}</button>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
