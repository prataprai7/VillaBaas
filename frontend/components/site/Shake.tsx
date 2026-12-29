"use client";

import { useEffect } from "react";
import { wantsMotion } from "@/lib/motion";

const BOX = ".vk-input, .vk-auth-box";
const FAILURE = ".vk-error, .vk-auth-failure";
const ID = "vk-shake";

function shake(element: Element | null | undefined) {
  if (!element || element.getAnimations().some((animation) => animation.id === ID)) return;
  const steps = [0, -7, 6, -4, 3, -1, 0].map((x) => `translateX(${x}px)`);
  element.animate({ transform: steps }, { id: ID, duration: 420, easing: "ease-in-out" });
}

const shakeField = (input: Element) => shake(input.closest(BOX));

/** Softly shakes a field that needs a change, and a message that something failed. */
export default function Shake() {
  useEffect(() => {
    if (!wantsMotion()) return;
    const page = document.getElementById("content")?.parentElement;
    if (!page) return;

    const changes = new MutationObserver((records) => {
      for (const { type, target, addedNodes, oldValue } of records) {
        if (type === "attributes") {
          const input = target as Element;
          if (oldValue !== "true" && input.getAttribute("aria-invalid") === "true") shakeField(input);
          continue;
        }
        for (const node of addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(FAILURE)) shake(node);
          // Problems of a group of choices or photos, which has no box to shake.
          else if (node.matches(".vk-input-problem") && !node.parentElement?.querySelector(".vk-input")) shake(node);
        }
      }
    });
    changes.observe(page, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-invalid"], attributeOldValue: true });

    // Sending again without a change shakes what was already wrong.
    const again = (event: Event) => {
      const form = event.target instanceof Element ? event.target.closest("form") : null;
      if (form) setTimeout(() => form.querySelectorAll("[aria-invalid='true']").forEach(shakeField), 50);
    };
    page.addEventListener("submit", again, true);
    return () => {
      changes.disconnect();
      page.removeEventListener("submit", again, true);
    };
  }, []);

  return null;
}
