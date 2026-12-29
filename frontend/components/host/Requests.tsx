import Link from "next/link";
import BookingHead from "@/components/booking/BookingHead";
import Icon from "@/components/site/Icon";
import { dayOf } from "@/lib/api/bookings-api";
import { HostBooking, HostOverview, sortForHost } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { guestCount } from "@/lib/villas";
import RequestDetails from "./RequestDetails";
import TimeLeft from "./TimeLeft";

/** All requests on the left, one of them on the right. Phones show one of the two. */
export default async function Requests({ host, openId }: { host: HostOverview; openId?: string }) {
  const i18n = await getI18n();
  const { t, dates } = i18n;
  const { waiting, paying, booked, closed } = sortForHost(host.bookings);
  const groups = [
    { title: t("req.waiting"), bookings: waiting },
    { title: t("req.paying"), bookings: paying },
    { title: t("req.booked"), bookings: booked },
    { title: t("req.closed"), bookings: closed },
  ].filter((group) => group.bookings.length > 0);

  const shown = openId ? host.bookings.find((b) => b._id === openId)! : groups[0]?.bookings[0];
  const nameOf = (b: HostBooking) => i18n.villa(host.villas.find((v) => v._id === b.villaId)?.name ?? "");

  return (
    <>
      <BookingHead title={t("host.requests")} lead={t("req.lead")} />
      <div className="vk-requests-page">
        {!shown ? (
          <section className="vk-bk-card">
            <h2>{t("req.none")}</h2>
            <p className="vk-bk-text">{t("req.noneText")}</p>
          </section>
        ) : (
          <div className={`vk-requests${openId ? " vk-requests-open" : ""}`}>
            <nav className="vk-requests-list" aria-label={t("req.all")}>
              {groups.map((group) => (
                <section key={group.title}>
                  <h2>{group.title}</h2>
                  <ul>
                    {group.bookings.map((b) => (
                      <li key={b._id}>
                        <Link href={`/host/requests/${b._id}`} aria-current={b === shown ? "true" : undefined} scroll={false}>
                          <b>{b.guestName}</b>
                          {b.stage === "requested" && b.answerBy && <TimeLeft until={b.answerBy} i18n={i18n} />}
                          <span>{t("host.stayLine", { dates: dates(dayOf(b.checkIn), dayOf(b.checkOut)), guests: guestCount(b.guests, i18n) })}</span>
                          {host.villas.length > 1 && <span>{nameOf(b)}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </nav>
            <div className="vk-request">
              <Link className="vk-bk-back vk-request-back" href="/host/requests">
                <Icon name="left" size={18} />
                {t("req.all")}
              </Link>
              <RequestDetails key={shown._id} booking={shown} host={host} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
