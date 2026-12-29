"use client";

import { useEffect } from "react";
import { wantsMotion } from "@/lib/motion";

/** What comes in as the visitor scrolls to it. motion.css has the movements. */
const RISING = [
  ".vk-section-head > *",
  ".vk-card",
  ".vk-rows li",
  ".vk-places-list h2",
  ".vk-places-list li",
  ".vk-inside-text > *",
  ".vk-steps li",
  ".vk-villa-part > h2",
  ".vk-lead",
  ".vk-facts li",
  ".vk-amenities > div",
  ".vk-not-included",
  ".vk-calendar",
  ".vk-location > div",
  ".vk-before > div",
  ".vk-quote-card > *",
  ".vk-trip-row",
  ".vk-list-how li",
  ".vk-list-calc > div",
  ".vk-list-two dl > div",
  ".vk-list-two details",
  ".vk-footer-top > *",
].join();
const OPENING = ".vk-places-photo, .vk-inside > div:not(.vk-inside-text), .vk-villa-map";
const DRAWN = ".vk-plans > div";
const WORDS = ".vk-closing-head";
const ALL = [RISING, OPENING, DRAWN, WORDS].join();

const STEP_MS = 90;
const LONGEST_WAIT = 5;
const DONE_AFTER_MS = 2600;

/**
 * Brings parts of a page in as they are scrolled to. Parts are only hidden
 * once this runs, and only below the screen, so nothing depends on it.
 */
export default function Motion() {
  useEffect(() => {
    if (!wantsMotion() || !("IntersectionObserver" in window)) return;
    const page = document.getElementById("content")?.parentElement;
    if (!page) return;
    const seen = new WeakSet<Element>();

    const watcher = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          const element = target as HTMLElement;
          const passed = boundingClientRect.bottom < 0; // jumped over, for example by a link further down
          if (!isIntersecting && !passed) continue;
          watcher.unobserve(element);
          if (passed) {
            delete element.dataset.motion;
            continue;
          }
          element.style.setProperty("--wait", `${Math.min(order++, LONGEST_WAIT) * STEP_MS}ms`);
          element.dataset.motion = "in";
          setTimeout(() => {
            delete element.dataset.motion;
            element.style.removeProperty("--wait");
          }, DONE_AFTER_MS);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    const look = () => {
      // Read all positions first and write after, so the page is only laid out once.
      const waiting = [...page.querySelectorAll<HTMLElement>(ALL)].filter((element) => {
        if (seen.has(element)) return false;
        seen.add(element);
        return element.getBoundingClientRect().top > window.innerHeight;
      });
      for (const element of waiting) {
        element.dataset.motion = "wait";
        watcher.observe(element);
      }
    };

    let frame = 0;
    const changes = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(look);
    });
    look();
    changes.observe(page, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      watcher.disconnect();
      page.querySelectorAll<HTMLElement>("[data-motion]").forEach((element) => delete element.dataset.motion);
    };
  }, []);

  return null;
}
