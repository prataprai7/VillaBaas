import Icon from "@/components/site/Icon";
import { hoursLeft } from "@/lib/host";
import type { I18n } from "@/lib/i18n/create-i18n";

const SOON_HOURS = 6;

/** How long the host still has to answer. */
export default function TimeLeft({ until, i18n }: { until: string; i18n: I18n }) {
  const hours = hoursLeft(until);
  return (
    <span className={`vk-left${hours < SOON_HOURS ? " vk-left-soon" : ""}`}>
      <Icon name="clock" size={16} />
      {hours === 0 ? i18n.t("host.lastHour") : i18n.plural("host.hourLeft", "host.hoursLeft", hours)}
    </span>
  );
}
