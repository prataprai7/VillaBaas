"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/site/Icon";
import TickMark from "@/components/site/TickMark";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

export default function ShareButton({ title }: { title: string }) {
  const { t } = useI18n();
  const [result, setResult] = useState("");

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(""), 4000);
    return () => clearTimeout(timer);
  }, [result]);

  async function share() {
    const url = window.location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => undefined); // the visitor closed the sheet
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult(t("villa.copied"));
    } catch {
      setResult(t("villa.copyFailed"));
    }
  }

  return (
    <div className="vk-share">
      <span role="status">{result}</span>
      <button type="button" className="vk-pill vk-pill-line" onClick={share}>
        {result && result === t("villa.copied") ? <TickMark size={20} /> : <Icon name="share" size={20} />}
        {t("villa.share")}
      </button>
    </div>
  );
}
