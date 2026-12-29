import BookingHead from "@/components/booking/BookingHead";
import HostCalendar from "@/components/host/HostCalendar";
import { requireHost } from "@/lib/api/host-server";
import { readStay, todayInNepal } from "@/lib/dates";
import { barsOf } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import Link from "next/link";

interface Props {
  searchParams: Promise<Record<"villa" | "from" | "to", string | string[] | undefined>>;
}

export default async function CalendarPage({ searchParams }: Props) {
  const [host, query, i18n] = await Promise.all([requireHost("/host/calendar"), searchParams, getI18n()]);
  if (!host) return null;
  const { t } = i18n;
  const text = (value?: string | string[]) => (typeof value === "string" ? value : "");
  const villa = host.villas.find((v) => v._id === query.villa) ?? host.villas[0];
  // From a declined request: its nights are chosen already.
  const { checkIn, checkOut } = readStay(text(query.from), text(query.to));

  return (
    <>
      <BookingHead title={t("host.calendar")} lead={t("cal.lead")} />
      <div className="vk-host-calendar">
        {host.villas.length > 1 && (
          <nav className="vk-which" aria-label={t("host.which")}>
            {host.villas.map((v) => (
              <Link key={v._id} href={`/host/calendar?villa=${v._id}`} aria-current={v === villa ? "true" : undefined}>
                {i18n.villa(v.name)}
              </Link>
            ))}
          </nav>
        )}
        <HostCalendar
          key={`${villa._id} ${checkIn}`}
          villa={villa}
          bars={barsOf(host.bookings, villa._id)}
          feePercent={host.feePercent}
          today={todayInNepal()}
          initial={checkIn ? { from: checkIn, to: checkOut } : undefined}
        />
      </div>
    </>
  );
}
