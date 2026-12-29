"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { OPENED_COOKIE } from "@/lib/i18n/config";
import { arrive, isVillaPage, leaveFor, stop, useGoing } from "@/lib/page-motion";
import PageShapes from "./PageShapes";
import SiteHeader from "./SiteHeader";
import "./page-motion.css";

/** Pages slide when the visitor moves between them, and a villa card grows into its page. */
export default function PageMotion() {
  const pathname = usePathname();
  const going = useGoing();
  const last = useRef(pathname);
  const isBack = useRef(false);

  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    arrive(isBack.current);
    isBack.current = false;
  }, [pathname]);

  useEffect(() => {
    document.cookie = `${OPENED_COOKIE}=1; path=/; samesite=lax`; // the curtain opens once per visit

    // Links have told the router by now, which is what prevents the usual page load.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || !event.defaultPrevented) return;
      const url = new URL(link.href);
      isBack.current = false;
      // A link to a part of a page doesn't open at the top, where the shapes are.
      if (url.origin !== window.location.origin || url.hash) return;
      const card = isVillaPage(url.pathname) ? link.closest(".vk-card")?.querySelector<HTMLElement>(".vk-card-photo") : null;
      leaveFor(url.pathname, card);
    };
    const onBack = () => {
      isBack.current = true;
      stop();
    };
    // The browser can bring a page back exactly as it was left.
    const onShow = (event: PageTransitionEvent) => event.persisted && stop();

    window.addEventListener("click", onClick);
    window.addEventListener("popstate", onBack);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("pageshow", onShow);
      stop();
    };
  }, []);

  if (!going?.shapes || going.inside) return null;
  return (
    <div className="vk-shapes" inert aria-hidden="true">
      <SiteHeader path={going.path} />
      <PageShapes path={going.path} photo={going.photo} />
    </div>
  );
}
