import Link from "next/link";
import BookingHead from "@/components/booking/BookingHead";
import DayStrip from "@/components/host/DayStrip";
import GuestRow from "@/components/host/GuestRow";
import TimeLeft from "@/components/host/TimeLeft";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import { dayOf } from "@/lib/api/bookings-api";
import { requireHost } from "@/lib/api/host-server";
import { todayInNepal } from "@/lib/dates";
import { barsOf, blockedBars, guestsFrom, HostBooking, isStaying, sortForHost } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { guestCount, villaHref } from "@/lib/villas";

const GUESTS_SHOWN = 4;

const sum = (bookings: HostBooking[], what: "total" | "net" | "paid" | "fee") => bookings.reduce((all, b) => all + b[what], 0);

export default async function TodayPage() {
  const [host, i18n] = await Promise.all([requireHost("/host"), getI18n()]);
  if (!host) return null;

  const { t, money, dates } = i18n;
  const { villas, bookings, feePercent } = host;
  const today = todayInNepal();
  const { waiting } = sortForHost(bookings);
  const guests = guestsFrom(bookings, today);
  const coming = guests.filter((b) => dayOf(b.checkIn) >= today);
  const tonight = guests.filter((b) => isStaying(b, today));
  const nameOf = (id: string) => i18n.villa(villas.find((v) => v._id === id)?.name ?? "");
  const hasMany = villas.length > 1;

  const lead = hasMany
    ? t("today.many", { date: i18n.date(today), n: new Set(tonight.map((b) => b.villaId)).size, total: villas.length })
    : tonight.length > 0
      ? t("today.full", { date: i18n.date(today), name: tonight[0].guestName })
      : t("today.empty", { date: i18n.date(today) });

  return (
    <>
      <BookingHead title={t("host.today")} lead={lead} />
      <div className="vk-bk vk-today">
        <section className="vk-bk-card">
          {waiting.length === 0 ? (
            <>
              <h2>{t("today.allAnswered")}</h2>
              <p className="vk-bk-text">{t("today.allAnsweredText")}</p>
              {bookings.length > 0 && <Link className="vk-link" href="/host/requests">{t("today.seeAll")}</Link>}
            </>
          ) : (
            <>
              <h2>{waiting.length === 1 ? t("today.waitingOne") : t("today.waiting", { n: waiting.length })}</h2>
              <ul className="vk-asks">
                {waiting.map((b, i) => (
                  <li key={b._id}>
                    <div>
                      <h3>{b.guestName}</h3>
                      <p>{t("host.stayLine", { dates: dates(dayOf(b.checkIn), dayOf(b.checkOut)), guests: guestCount(b.guests, i18n) })}</p>
                      {hasMany && <p>{nameOf(b.villaId)}</p>}
                    </div>
                    <p className="vk-asks-money"><b>{money(b.net)}</b>{t("host.youGet")}</p>
                    {b.answerBy && <TimeLeft until={b.answerBy} i18n={i18n} />}
                    <Link className={`vk-pill ${i === 0 ? "vk-pill-red" : "vk-pill-line"}`} href={`/host/requests/${b._id}`} aria-label={t("today.answerTo", { name: b.guestName })}>
                      {t("today.answer")}
                      {i === 0 && <Icon name="arrow" size={18} strokeWidth={1.8} />}
                    </Link>
                    {b.message && <p className="vk-asks-said">{t("host.quote", { text: b.message })}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="vk-bk-card">
          <h2>{t("today.money")}</h2>
          <p className="vk-pay-due vk-today-money">
            <b>{money(sum(coming, "net"))}</b>
            <span>{i18n.plural("today.moneyFromOne", "today.moneyFrom", coming.length)}</span>
          </p>
          <dl className="vk-sum">
            <div><dt>{t("today.guestsPay")}</dt><dd>{money(sum(coming, "total"))}</dd></div>
            <div><dt>{t("req.fee", { n: feePercent })}</dt><dd>−{money(sum(coming, "fee"))}</dd></div>
            <div><dt>{t("today.guestsPaid")}</dt><dd>{money(sum(coming, "paid"))}</dd></div>
          </dl>
        </section>

        <section className="vk-bk-card vk-today-wide">
          <div className="vk-host-row">
            <h2>{t("today.weeks")}</h2>
            <Link className="vk-link" href="/host/calendar">{t("today.openCalendar")}</Link>
          </div>
          {villas.map((villa) => (
            <div key={villa._id} className="vk-today-strip">
              {hasMany && <h3>{i18n.villa(villa.name)}</h3>}
              <DayStrip
                first={today}
                today={today}
                bars={[...barsOf(bookings, villa._id), ...blockedBars(villa)]}
                label={hasMany ? `${t("today.weeks")}, ${i18n.villa(villa.name)}` : t("today.weeks")}
                i18n={i18n}
              />
            </div>
          ))}
        </section>

        <section className="vk-bk-card">
          <h2>{t("today.guests")}</h2>
          {guests.length === 0 && <p className="vk-bk-text">{t("today.noGuests")}</p>}
          <ul>
            {guests.slice(0, GUESTS_SHOWN).map((b) => (
              <GuestRow key={b._id} booking={b} villa={hasMany ? nameOf(b.villaId) : undefined} today={today} i18n={i18n} />
            ))}
          </ul>
          {guests.length > GUESTS_SHOWN && <Link className="vk-link" href="/host/requests">{t("today.seeAll")}</Link>}
        </section>

        <div className="vk-today-villas">
          {villas.map((villa) => (
            <section key={villa._id}>
              <div className="vk-today-photo">
                <Photo src={villa.img} alt="" sizes="(max-width: 1080px) 100vw, 400px" />
              </div>
              <h2>{i18n.villa(villa.name)}</h2>
              <p>{i18n.place(villa.area)}</p>
              <p>{t(villa.visible ? "today.visible" : "today.hidden")}</p>
              {villa.visible && (
                <Link className="vk-pill vk-pill-green" href={villaHref(villa)}>
                  {t("today.see")}
                  <Icon name="arrow" size={18} strokeWidth={1.8} />
                </Link>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
