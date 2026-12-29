"use client";

import { addDays } from "@/lib/dates";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

interface Props {
  refundUntil?: string;
  today: string;
  /** The stay is already paid for. */
  booked?: boolean;
}

/** Until when the guest gets everything back. */
export default function RefundRule({ refundUntil, today, booked }: Props) {
  const { t, date } = useI18n();
  if (!refundUntil) return <p className="vk-bk-text">{t("refund.unknown")}</p>;
  if (today > refundUntil) return <p className="vk-bk-text">{t(booked ? "refund.lateTrip" : "refund.late")}</p>;
  return (
    <div className="vk-refund">
      <p>
        <b>{t("refund.full")}</b>
        {t("refund.by", { date: date(refundUntil) })}
      </p>
      <p>
        <b>{t("refund.none")}</b>
        {t("refund.from", { date: date(addDays(refundUntil, 1)) })}
      </p>
    </div>
  );
}
