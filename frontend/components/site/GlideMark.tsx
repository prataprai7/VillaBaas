"use client";

import { useLayoutEffect, useRef } from "react";

interface Props {
  /** Changes with the chosen tab. */
  at: string;
  /** Finds the chosen tab in the row this mark is in. */
  on: string;
}

/** Marks the chosen tab of a row, and slides over when another one is chosen. The row needs `position: relative`. */
export default function GlideMark({ at, on }: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const mark = ref.current!;
    const row = mark.parentElement!;
    const tab = row.querySelector<HTMLElement>(on);
    if (!tab) return void delete mark.dataset.on;

    const place = () => {
      // A hidden row has no size. It is placed when it shows.
      if (!tab.offsetWidth) return;
      mark.style.translate = `${tab.offsetLeft}px ${tab.offsetTop}px`;
      mark.style.width = `${tab.offsetWidth}px`;
      mark.style.height = `${tab.offsetHeight}px`;
      if (!("on" in mark.dataset)) {
        // The first time it is simply there.
        mark.style.transition = "none";
        mark.dataset.on = "";
        void mark.offsetWidth;
        mark.style.transition = "";
      }
    };
    place();
    const sizes = new ResizeObserver(place);
    sizes.observe(row);
    sizes.observe(tab);
    return () => sizes.disconnect();
  }, [at, on]);

  return <i ref={ref} className="vk-mark" aria-hidden="true" />;
}
