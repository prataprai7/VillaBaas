"use client";

import Link from "next/link";
import GuestStepper from "@/components/site/GuestStepper";
import Icon from "@/components/site/Icon";
import { useAuth } from "@/lib/contexts/AuthContext";
import { countNights } from "@/lib/dates";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { withNext } from "@/lib/next-path";
import type { UnknownPriceReason } from "@/lib/pricing";
import { writeSearch } from "@/lib/search-query";
import { useBooking } from "./BookingProvider";

interface Props {
  /** The villa's starting price, as text. */
  price: { amount: string; perNight: string };
}

export default function BookingCard({ price: startingPrice }: Props) {
  const i18n = useI18n();
  const { t } = i18n;
  const { user } = useAuth();
  const { villa, stay, guests, setGuests, price } = useBooking();

  const onRequest = villa.price <= 0;
  const nights = stay.checkOut ? countNights(stay.checkIn, stay.checkOut) : 0;
  const approximate = villa.pricing?.approximate;

  const explain = (reason: UnknownPriceReason) =>
    t(`book.unknown.${reason}`, {
      n: villa.pricing?.guestsIncluded ?? villa.guests,
      days: villa.pricing?.days ? i18n.weekdays(villa.pricing.days) : "",
    });
  const problem = onRequest ? explain("onRequest") : price && !price.known ? explain(price.reason) : null;

  const bookUrl = `${villa.href}/book${writeSearch({ ...stay, guests })}`;
  const goUrl = user ? bookUrl : withNext("/login", bookUrl);

  const button = (short: boolean) => {
    if (problem) return null;
    if (price?.known) {
      return (
        <Link className="vk-pill vk-pill-red" href={goUrl}>
          {t("book.go")}
          {!short && <Icon name="arrow" size={18} strokeWidth={1.8} />}
        </Link>
      );
    }
    return (
      <a className="vk-pill vk-pill-red" href="#dates">
        {t(stay.checkIn ? "book.chooseLeave" : "book.choose")}
        {!short && <Icon name="arrow" size={18} strokeWidth={1.8} />}
      </a>
    );
  };

  return (
    <>
      <aside className="vk-book" aria-label={t("book.label")}>
        <div className="vk-book-card">
          <p className="vk-book-price">{startingPrice.amount}</p>
          <p className="vk-book-per">{startingPrice.perNight}</p>

          <div className="vk-book-dates">
            <a href="#dates">
              <b>{t("search.checkIn")}</b>
              <span>{stay.checkIn ? i18n.date(stay.checkIn) : t("search.addDate")}</span>
            </a>
            <a href="#dates">
              <b>{t("search.checkOut")}</b>
              <span>{stay.checkOut ? i18n.date(stay.checkOut) : t("search.addDate")}</span>
            </a>
          </div>
          <div className="vk-book-guests">
            <b>{t("search.guests")}</b>
            <GuestStepper value={guests} max={villa.guests} onChange={setGuests} />
          </div>

          <div aria-live="polite">
            {price?.known && (
              <dl className="vk-book-sum">
                <div>
                  <dt>{t("book.total")}, {i18n.plural("count.night", "count.nights", nights)}</dt>
                  <dd key={price.total} className="vk-pop">{i18n.money(price.total, approximate)}</dd>
                </div>
              </dl>
            )}
            {problem && <p className="vk-book-problem">{problem}</p>}
          </div>

          {button(false)}
          {!problem && <p className="vk-book-note">{t(price?.known && !user ? "book.login" : "book.note")}</p>}
        </div>
      </aside>

      <div className="vk-book-bar">
        <p>
          <b>{price?.known ? i18n.money(price.total, approximate) : startingPrice.amount}</b>
          <span>{price?.known ? i18n.plural("count.night", "count.nights", nights) : startingPrice.perNight}</span>
        </p>
        {button(true)}
      </div>
    </>
  );
}
