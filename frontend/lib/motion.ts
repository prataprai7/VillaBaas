import { RefObject, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

export const EASE_OUT = "cubic-bezier(0.2, 0.7, 0.2, 1)";

/** False for visitors who asked their device for less movement. */
export const wantsMotion = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lets the items of a list glide to their new places when the list is sorted
 * or filtered. Items need a stable key.
 */
export function useGlide(ref: RefObject<HTMLElement | null>, order: string) {
  const last = useRef<{ width: number; places: Map<Element, { x: number; y: number }> } | null>(null);

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) {
      last.current = null;
      return;
    }
    const items = [...list.children] as HTMLElement[];
    const before = last.current;
    const places = new Map(items.map((item) => [item as Element, { x: item.offsetLeft, y: item.offsetTop }]));
    last.current = { width: list.clientWidth, places };
    if (!before || before.width !== list.clientWidth || !wantsMotion()) return;

    for (const item of items) {
      const from = before.places.get(item);
      const to = places.get(item)!;
      if (!from) {
        item.animate([{ opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1 }], { duration: 500, easing: EASE_OUT });
      } else if (Math.abs(from.y - to.y) > window.innerHeight) {
        // Too far to follow with the eye, so it only arrives.
        const side = Math.sign(from.y - to.y) * 80;
        item.animate(
          [{ opacity: 0, transform: `translateY(${side}px)` }, { opacity: 1, transform: "none" }],
          { duration: 550, easing: EASE_OUT }
        );
      } else if (from.x !== to.x || from.y !== to.y) {
        item.animate(
          [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }],
          { duration: 650, easing: EASE_OUT }
        );
      }
    }
  }, [ref, order]);
}

/** Changes the whole page's look in a circle that grows from the pressed button. */
export function spreadFrom(button: HTMLElement, change: () => void) {
  if (!document.startViewTransition || !wantsMotion()) return change();
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const root = document.documentElement;
  root.classList.add("vk-spreading");
  const transition = document.startViewTransition(() => flushSync(change));
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(0.5, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => undefined); // the browser skipped it; the look has changed all the same
  transition.finished.finally(() => root.classList.remove("vk-spreading"));
}
