import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "@/components/site/Icon";
import { getI18n } from "@/lib/i18n/server";

const STEPS = ["bk.step.review", "bk.step.host", "bk.step.pay", "bk.step.booked"] as const;

interface Props {
  back?: { href: string; label: string };
  /** A line with a tick above the title. */
  done?: string;
  title: string;
  lead?: string;
  /** Which of the four booking steps this page is. */
  step?: number;
  side?: ReactNode;
}

/** Title of a booking or trip page, on the sage ground. */
export default async function BookingHead({ back, done, title, lead, step, side }: Props) {
  const { t } = await getI18n();
  return (
    <div className={`vk-bk-head${step === undefined ? "" : " vk-bk-head-steps"}`}>
      <div className="vk-bk-title">
        <div>
          {back && (
            <Link className="vk-bk-back" href={back.href}>
              <Icon name="left" size={18} />
              {back.label}
            </Link>
          )}
          {done && (
            <p className="vk-bk-done">
              <Icon name="tick" size={18} />
              {done}
            </p>
          )}
          <h1>{title}</h1>
          {lead && <p className="vk-bk-lead">{lead}</p>}
        </div>
        {side}
      </div>
      {step !== undefined && (
        <ol className="vk-bk-steps" aria-label={t("bk.steps")}>
          {STEPS.map((key, i) => (
            <li key={key} className={i <= step ? "vk-bk-step-on" : undefined} aria-current={i === step ? "step" : undefined}>
              {t(key)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
