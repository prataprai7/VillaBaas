import { RefObject, useCallback, useEffect } from "react";
import { EASE_OUT, wantsMotion } from "./motion";

type Side = "left" | "right";

const MOST = 0.3; // how much wider a photo gets at most
const DRAG_FROM_PX = 5;
const NEXT_FROM_PX = 50;

const slideAt = (strip: HTMLElement, side: Side) =>
  (side === "left" ? strip.firstElementChild : strip.lastElementChild)?.querySelector("img");
const stretched = (by: number) => `scale(${1 + by}, ${1 + by / 4})`;

function settle(image: HTMLElement, by: number, frames = [stretched(by), "none"]) {
  image.style.transform = "";
  image.animate({ transform: frames }, { duration: 550, easing: EASE_OUT });
}

/**
 * Lets a mouse drag a strip of photos, and stretches the first or last photo
 * like rubber when a finger or the mouse pulls past the end.
 * `onDrop` gets how many photos to move by after a drag with the mouse.
 */
export function useStretch(stripRef: RefObject<HTMLElement | null>, onDrop: (steps: number, left: number) => void) {
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    let pulled: { image: HTMLElement; side: Side; from: number; by: number } | null = null;

    const pull = (x: number, movedBy: number) => {
      const end = strip.scrollWidth - strip.clientWidth;
      if (!pulled) {
        const side = movedBy > 0 && strip.scrollLeft <= 1 ? "left" : movedBy < 0 && strip.scrollLeft >= end - 1 ? "right" : null;
        const image = side && slideAt(strip, side);
        if (!image || !wantsMotion()) return;
        image.style.transformOrigin = `${side} center`;
        pulled = { image, side: side!, from: x, by: 0 };
      }
      const distance = pulled.side === "left" ? x - pulled.from : pulled.from - x;
      if (distance < 0) return release();
      // The further it is pulled, the harder it gets.
      pulled.by = MOST * (1 - Math.exp(-distance / (strip.clientWidth * 0.55)));
      pulled.image.style.transform = stretched(pulled.by);
    };
    const release = () => {
      if (pulled) settle(pulled.image, pulled.by);
      pulled = null;
    };

    // A finger scrolls the strip by itself.
    let last = 0;
    const onTouchStart = (event: TouchEvent) => {
      last = event.touches[0].clientX;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 1) return release();
      const { clientX } = event.touches[0];
      pull(clientX, clientX - last);
      last = clientX;
    };

    // A mouse doesn't.
    let drag: { x: number; left: number; on: boolean } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button === 0) drag = { x: event.clientX, left: strip.scrollLeft, on: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      const moved = event.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(moved) < DRAG_FROM_PX) return;
        drag.on = true;
        strip.setPointerCapture(event.pointerId);
        strip.dataset.drag = "";
      }
      strip.scrollLeft = drag.left - moved;
      pull(event.clientX, moved);
    };
    const onUp = (event: PointerEvent) => {
      const done = drag;
      drag = null;
      release();
      if (!done?.on) return;
      const moved = event.clientX - done.x;
      onDrop(Math.abs(moved) < NEXT_FROM_PX ? 0 : -Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved) / strip.clientWidth)), done.left);
      // Snapping comes back once the photo is in its place, otherwise it would jump there.
      setTimeout(() => !drag && delete strip.dataset.drag, 700);
    };
    const noGhost = (event: Event) => event.preventDefault();

    const touch = { passive: true };
    strip.addEventListener("touchstart", onTouchStart, touch);
    strip.addEventListener("touchmove", onTouchMove, touch);
    strip.addEventListener("touchend", release);
    strip.addEventListener("touchcancel", release);
    strip.addEventListener("pointerdown", onDown);
    strip.addEventListener("pointermove", onMove);
    strip.addEventListener("pointerup", onUp);
    strip.addEventListener("pointercancel", onUp);
    strip.addEventListener("dragstart", noGhost);
    return () => {
      strip.removeEventListener("touchstart", onTouchStart);
      strip.removeEventListener("touchmove", onTouchMove);
      strip.removeEventListener("touchend", release);
      strip.removeEventListener("touchcancel", release);
      strip.removeEventListener("pointerdown", onDown);
      strip.removeEventListener("pointermove", onMove);
      strip.removeEventListener("pointerup", onUp);
      strip.removeEventListener("pointercancel", onUp);
      strip.removeEventListener("dragstart", noGhost);
    };
  }, [stripRef, onDrop]);

  /** A short stretch, for the arrow keys at the end. */
  return useCallback(
    (side: Side) => {
      const image = stripRef.current && slideAt(stripRef.current, side);
      if (!image || !wantsMotion()) return;
      image.style.transformOrigin = `${side} center`;
      settle(image, 0, ["none", stretched(0.06), "none"]);
    },
    [stripRef]
  );
}
