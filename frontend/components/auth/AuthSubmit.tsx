"use client";

import TickButton from "@/components/site/TickButton";

export default function AuthSubmit({ busy, done = false, label, busyLabel }: { busy: boolean; done?: boolean; label: string; busyLabel: string }) {
  return <TickButton type="submit" className="vk-pill-red vk-auth-go" busy={busy} done={done} stay arrow label={label} busyLabel={busyLabel} />;
}
