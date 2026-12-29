"use client";

import Icon from "@/components/site/Icon";

export default function AuthSubmit({ busy, label, busyLabel }: { busy: boolean; label: string; busyLabel: string }) {
  return (
    <button type="submit" className="vk-pill vk-pill-red vk-auth-go" disabled={busy} aria-busy={busy}>
      {busy ? busyLabel : label}
      {!busy && <Icon name="arrow" size={18} strokeWidth={1.8} />}
    </button>
  );
}
