"use client";

import type { ReactNode } from "react";
import { PanelShapes } from "@/components/site/PageShapes";
import { useGoing } from "@/lib/page-motion";

/** The part below the tabs, with grey shapes over it while the next host page loads. */
export default function HostPage({ children }: { children: ReactNode }) {
  const going = useGoing();
  return (
    <div className="vk-host-page">
      {children}
      {going?.inside && going.shapes && <div className="vk-host-shapes vk-shapes-in" aria-hidden="true"><PanelShapes /></div>}
    </div>
  );
}
