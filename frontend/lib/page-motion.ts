import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { EASE_OUT, wantsMotion } from "./motion";

/** The page the visitor is on the way to. */
export interface Going {
  path: string;
  /** Grey shapes stand in for the page. */
  shapes: boolean;
  /** Address of the villa photo that grew out of its card. */
  photo?: string;
  /** Between two host pages, where the tabs stay. */
  inside: boolean;
}

interface Trip extends Going {
  /** The next page is there. */
  arrived: boolean;
  /** Nothing moves any more, so the shapes may go. */
  still: boolean;
  timer?: ReturnType<typeof setTimeout>;
}

const SHAPES_AFTER_MS = 160; // a page that comes sooner needs none
const GIVE_UP_AFTER_MS = 8000;
const PHOTO_WAIT_MS = 900;

/** The pages inside SiteShell. Others have another frame, and shapes could not stay over them. */
const SITE_PAGES = /^\/($|(villas|trips|host|login|signup|forgot-password|list-your-villa|terms|privacy)(\/|$))/;
const isForm = (path: string) => /^\/(login|signup|forgot-password|reset-password)(\/|$)/.test(path);
const isMembers = (path: string) => /^\/(trips|host)(\/|$)/.test(path);
export const isVillaPage = (path: string) => /^\/villas\/[^/]+$/.test(path);

let going: Going | null = null;
let trip: Trip | null = null;
const listeners = new Set<() => void>();

function setGoing(next: Going | null) {
  going = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useGoing = () => useSyncExternalStore(subscribe, () => going, () => null);

/**
 * Call this when a link to another page is pressed. The router loads that page
 * as always. Until it is there, grey shapes slide in, or the villa's photo
 * grows out of `card`.
 */
export function leaveFor(path: string, card?: HTMLElement | null) {
  const from = window.location.pathname;
  if (path === from || !SITE_PAGES.test(path)) return;
  // Asking for a page that needs a login can lead back to this same form, and then no page would arrive.
  if (isForm(from) && isMembers(path)) return;

  stop();
  const inside = /^\/host(\/|$)/.test(from) && /^\/host(\/|$)/.test(path);
  const image = isVillaPage(path) ? card?.querySelector("img") : null;
  const mine: Trip = { path, inside, shapes: false, photo: image?.currentSrc || undefined, arrived: false, still: false };
  trip = mine;

  const show = () => {
    if (trip !== mine || mine.arrived) return;
    mine.shapes = true;
    flushSync(() => setGoing({ ...mine }));
    document.documentElement.classList.toggle("vk-grown", Boolean(mine.photo));
  };
  const giveUp = () => trip === mine && stop();

  if (inside || !document.startViewTransition || !wantsMotion()) {
    mine.still = true;
    setGoing({ ...mine }); // the tabs already move
    mine.timer = setTimeout(() => {
      show();
      mine.timer = setTimeout(giveUp, GIVE_UP_AFTER_MS);
    }, SHAPES_AFTER_MS);
    return;
  }

  const header = document.querySelector(".vk-header");
  const names = ["vk-going", mine.photo ? "vk-going-grow" : "vk-going-slide"];
  // The header stays where it is, unless it was scrolled out of sight.
  if (header && header.getBoundingClientRect().top > -8) names.push("vk-going-header");
  const root = document.documentElement;
  root.classList.add(...names);
  if (mine.photo) card!.style.viewTransitionName = "vk-photo";

  const transition = document.startViewTransition(() => {
    if (card) card.style.viewTransitionName = "";
    show();
  });
  transition.ready.catch(() => undefined); // skipped, for example in a hidden tab
  transition.finished.finally(() => {
    if (card) card.style.viewTransitionName = "";
    if (trip === mine || !trip) root.classList.remove("vk-going", "vk-going-grow", "vk-going-slide", "vk-going-header");
    mine.still = true;
    void lift(mine);
  });
  mine.timer = setTimeout(giveUp, GIVE_UP_AFTER_MS);
}

/** Call this when the address has changed, before the new page is painted. */
export function arrive(isBack: boolean) {
  const mine = trip;
  if (!mine) return slideIn(isBack);
  mine.arrived = true;
  if (!mine.shapes && mine.still) {
    stop();
    slideIn(false, mine.inside);
  } else void lift(mine);
}

/** Forgets the page the visitor was on the way to. */
export function stop() {
  clearTimeout(trip?.timer);
  trip = null;
  if (going) setGoing(null);
}

async function lift(mine: Trip) {
  if (trip !== mine || !mine.arrived || !mine.still) return;
  if (mine.photo) {
    const photo = document.querySelector<HTMLImageElement>("#content .vk-gallery-strip img");
    const wait = new Promise((done) => setTimeout(done, PHOTO_WAIT_MS));
    await Promise.race([photo?.decode().catch(() => undefined), wait]);
  }
  const shapes = document.querySelector<HTMLElement>(".vk-shapes");
  if (shapes && wantsMotion()) {
    await shapes.animate({ opacity: [1, 0] }, { duration: 260, easing: "ease-out", fill: "forwards" }).finished.catch(() => undefined);
  }
  if (trip === mine) stop();
}

function slideIn(isBack: boolean, inside = false) {
  if (!wantsMotion()) return;
  const page = (inside && document.querySelector<HTMLElement>(".vk-host-page")) || document.getElementById("content");
  const from = `${isBack ? "-" : ""}${inside ? "40px" : "min(16vw, 200px)"}`;
  page?.animate({ translate: [from, "0"], opacity: [0, 1] }, { duration: 480, easing: EASE_OUT });
}
