"use client";

import { KeyboardEvent, useCallback, useRef, useState } from "react";
import GlideMark from "@/components/site/GlideMark";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import { nth } from "@/components/site/Words";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { useStretch } from "@/lib/use-stretch";

/** Photos to swipe or step through, with small ones below to jump to. */
export default function Gallery({ photos }: { photos: { url: string; caption: string }[] }) {
  const { t } = useI18n();
  const stripRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const goal = useRef<number | null>(null);
  const [current, setCurrent] = useState(0);
  const total = photos.length;

  // After a drag with the mouse, from the photo where it started.
  const drop = useRef((steps: number, left: number) => {});
  drop.current = (steps, left) => show(Math.round(left / stripRef.current!.clientWidth) + steps);
  const nudge = useStretch(stripRef, useCallback((steps: number, left: number) => drop.current(steps, left), []));

  function show(index: number) {
    const next = Math.min(total - 1, Math.max(0, index));
    goal.current = next;
    mark(next);
    const strip = stripRef.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.scrollTo({ left: strip.clientWidth * next, behavior: calm ? "auto" : "smooth" });
  }

  function mark(index: number) {
    setCurrent(index);
    const thumbs = thumbsRef.current;
    const thumb = thumbs?.children[index] as HTMLElement | undefined;
    if (thumbs && thumb) thumbs.scrollTo({ left: thumb.offsetLeft - thumbs.clientWidth / 2 + thumb.offsetWidth / 2 });
  }

  function onScroll() {
    const strip = stripRef.current!;
    const index = Math.round(strip.scrollLeft / strip.clientWidth);
    // While the strip glides to a chosen photo, the ones it passes don't count.
    if (goal.current !== null) {
      if (index === goal.current) goal.current = null;
      return;
    }
    if (index !== current) mark(index);
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    if (current + step < 0) nudge("left");
    else if (current + step >= total) nudge("right");
    else show(current + step);
  }

  const { caption } = photos[current];
  return (
    <section className="vk-gallery" aria-label={t("villa.photos")}>
      <div className="vk-gallery-frame">
        <div
          ref={stripRef}
          className="vk-gallery-strip"
          tabIndex={0}
          role="group"
          aria-label={t("villa.photos")}
          onScroll={onScroll}
          onPointerDown={() => { goal.current = null; }}
          onKeyDown={onKeyDown}
        >
          {photos.map((photo, i) => (
            <div key={photo.url}>
              <Photo
                src={photo.url}
                alt={photo.caption || t("villa.photo", { n: i + 1 })}
                sizes="(max-width: 1080px) 100vw, 860px"
                priority={i === 0}
              />
            </div>
          ))}
        </div>
        <p className="vk-label" aria-live="polite">
          {t("villa.photoCount", { n: current + 1, total })}
          {caption && <span>. {caption}</span>}
        </p>
        {total > 1 && (
          <div className="vk-gallery-steps">
            <button type="button" className="vk-round" aria-label={t("villa.previous")} disabled={current === 0} onClick={() => show(current - 1)}>
              <Icon name="left" />
            </button>
            <button type="button" className="vk-round" aria-label={t("villa.next")} disabled={current === total - 1} onClick={() => show(current + 1)}>
              <Icon name="right" />
            </button>
          </div>
        )}
      </div>
      {total > 1 && (
        <div ref={thumbsRef} className="vk-thumbs">
          {photos.map((photo, i) => (
            <button
              key={photo.url}
              type="button"
              style={nth(i)}
              aria-label={`${t("villa.photo", { n: i + 1 })}${photo.caption && `: ${photo.caption}`}`}
              aria-current={i === current}
              onClick={() => show(i)}
            >
              <span><Photo src={photo.url} alt="" sizes="112px" /></span>
            </button>
          ))}
          <GlideMark at={String(current)} on="[aria-current='true']" />
        </div>
      )}
    </section>
  );
}
