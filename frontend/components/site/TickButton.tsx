"use client";

import { ButtonHTMLAttributes, useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import Icon from "./Icon";
import TickMark from "./TickMark";

const TICK_MS = 1100;

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  busyLabel: string;
  busy: boolean;
  /** It worked. The button turns into a tick. */
  done: boolean;
  /** Keep the tick, because the next page is on its way. Otherwise the button comes back. */
  stay?: boolean;
  /** The tick has been seen. */
  onTicked?: () => void;
  arrow?: boolean;
}

export default function TickButton({ label, busyLabel, busy, done, stay, onTicked, arrow, className = "", disabled, ...rest }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLButtonElement>(null);
  const [ticked, setTicked] = useState(false);
  const seen = useRef(onTicked);
  seen.current = onTicked;

  useLayoutEffect(() => {
    if (!done) return setTicked(false);
    ref.current!.style.setProperty("--half", `${ref.current!.offsetHeight / 2}px`);
    setTicked(true);
    if (stay) return;
    const timer = setTimeout(() => {
      setTicked(false);
      seen.current?.();
    }, TICK_MS);
    return () => clearTimeout(timer);
  }, [done, stay]);

  return (
    <button
      type="button"
      {...rest}
      ref={ref}
      className={`vk-pill vk-tick-button ${className}`}
      disabled={disabled || busy || ticked}
      aria-busy={busy && !ticked}
      aria-label={ticked ? t("common.done") : undefined}
      data-ticked={ticked || undefined}
    >
      <span>
        {busy && !ticked ? busyLabel : label}
        {arrow && !busy && <Icon name="arrow" size={18} strokeWidth={1.8} />}
      </span>
      {ticked && <TickMark size={26} />}
    </button>
  );
}
