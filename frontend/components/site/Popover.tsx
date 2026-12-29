"use client";

import { ReactNode, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { useDismiss } from "@/lib/use-dismiss";

interface Props {
  label: string;
  /** What the closed button shows. */
  button: ReactNode;
  buttonClassName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wide?: boolean;
  align?: "left" | "right";
  children: ReactNode;
}

/** A panel under its button. On phones it comes up from the bottom of the screen. */
export default function Popover({ label, button, buttonClassName, open, onOpenChange, wide, align = "left", children }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useDismiss(ref, open, () => onOpenChange(false));

  useEffect(() => {
    if (!open) return;
    const trigger = buttonRef.current;
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      // Give the keyboard back to the button, unless the visitor has moved on.
      if (document.activeElement === document.body) trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className="vk-popover" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        className={buttonClassName}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
      >
        {button}
      </button>
      {open && (
        <>
          <div className="vk-sheet-shade" onClick={() => onOpenChange(false)} />
          <div
            ref={panelRef}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            className={`vk-panel vk-panel-${align}${wide ? " vk-panel-wide" : ""}`}
          >
            {children}
            <button type="button" className="vk-pill vk-pill-ink vk-sheet-done" onClick={() => onOpenChange(false)}>
              {t("common.done")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
