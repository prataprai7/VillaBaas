"use client";

import { ReactNode, useEffect, useRef } from "react";
import Icon, { IconName } from "@/components/site/Icon";

/** Takes the place of a form that was sent, and tells screen readers so. */
export default function AuthMessage({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="vk-auth-message">
      <i><Icon name={icon} size={24} /></i>
      <h2 ref={ref} tabIndex={-1}>{title}</h2>
      {children}
    </div>
  );
}
