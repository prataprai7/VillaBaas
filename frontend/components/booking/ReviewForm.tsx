"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useRef, useState } from "react";
import GuestStepper from "@/components/site/GuestStepper";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import type { BookableVilla } from "@/components/villa/BookingProvider";
import { ApiError, Arrival, ARRIVALS, sendStayRequest } from "@/lib/api/bookings-api";
import { countNights } from "@/lib/dates";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { priceStay, splitStay } from "@/lib/pricing";
import { writeSearch } from "@/lib/search-query";
import { stayTerms, VillaTerms } from "@/lib/terms";
import RefundRule from "./RefundRule";

interface Props {
  villa: BookableVilla & { photo: string; about: string; terms?: VillaTerms; rules: string[] };
  stay: { checkIn: string; checkOut: string };
  initialGuests: number;
  guestName: string;
  today: string;
}

const hasName = (value: string) => value.trim().length >= 2;
/** Same rule as StayRequestDTO in the backend. */
const hasPhone = (value: string) => /^\+?[\d\s()-]{7,20}$/.test(value.trim()) && value.replace(/\D/g, "").length >= 7;

export default function ReviewForm({ villa, stay, initialGuests, guestName, today }: Props) {
  const i18n = useI18n();
  const { t, money, date } = i18n;
  const router = useRouter();
  const [guests, setGuests] = useState(initialGuests);
  const [name, setName] = useState(guestName);
  const [phone, setPhone] = useState("");
  const [arrival, setArrival] = useState<Arrival>("unknown");
  const [message, setMessage] = useState("");
  // Fields the guest has filled in and left; only those can show a problem.
  const [left, setLeft] = useState({ name: false, phone: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const { checkIn, checkOut } = stay;
  const nights = countNights(checkIn, checkOut);
  const price = priceStay(villa, checkIn, checkOut, guests);
  const parts = splitStay(villa, checkIn, checkOut, guests);
  const terms = price.known ? stayTerms(villa.terms, price.total, checkIn, today) : {};
  const rest = price.known && terms.advance !== undefined ? price.total - terms.advance : 0;
  const datesUrl = `${villa.href}${writeSearch({ ...stay, guests })}#dates`;

  const nameProblem = left.name && !hasName(name);
  const phoneProblem = left.phone && !hasPhone(phone);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !price.known) return;
    setLeft({ name: true, phone: true });
    if (!hasName(name)) return nameRef.current?.focus();
    if (!hasPhone(phone)) return phoneRef.current?.focus();

    setBusy(true);
    setError("");
    try {
      const booking = await sendStayRequest({
        villaId: villa.id,
        ...stay,
        guests,
        guestName: name.trim(),
        phone: phone.trim(),
        arrival,
        message: message.trim() || undefined,
      });
      router.push(`/trips/${booking._id}`);
    } catch (problem) {
      setError(problem instanceof ApiError && problem.status < 500 ? i18n.server(problem.message) : t("bk.failed"));
      setBusy(false);
    }
  };

  return (
    <form className="vk-bk" noValidate onSubmit={send}>
      <div className="vk-bk-main">
        <section className="vk-bk-card">
          <h2>{t("review.stay")}</h2>
          <div className="vk-review-stay">
            <div className="vk-review-photo">
              <Photo src={villa.photo} alt="" sizes="(max-width: 760px) 100vw, 300px" />
            </div>
            <div className="vk-review-facts">
              <p>
                <b>{i18n.villa(villa.name)}</b>
                <span>{villa.about}</span>
              </p>
              <div>
                <p>
                  <b>{i18n.dates(checkIn, checkOut)}</b>
                  <span>{i18n.plural("count.night", "count.nights", nights)}</span>
                </p>
                <Link className="vk-text-button" href={datesUrl} aria-label={t("review.changeDates")}>{t("review.change")}</Link>
              </div>
              <div>
                <p>
                  <b>{t("search.guests")}</b>
                  <span>{t("review.atMost", { n: villa.guests })}</span>
                </p>
                <GuestStepper value={guests} max={villa.guests} onChange={setGuests} />
              </div>
            </div>
          </div>
        </section>

        <section className="vk-bk-card">
          <h2>{t("review.host")}</h2>
          <div className="vk-inputs">
            <div>
              <div className="vk-input">
                <label htmlFor="guest-name">{t("review.name")}</label>
                <input
                  ref={nameRef}
                  id="guest-name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  aria-invalid={nameProblem}
                  aria-describedby={nameProblem ? "name-problem" : undefined}
                  onChange={(event) => setName(event.target.value)}
                  onBlur={() => name && setLeft((now) => ({ ...now, name: true }))}
                />
              </div>
              {nameProblem && <p id="name-problem" className="vk-input-problem">{t("review.nameMissing")}</p>}
            </div>
            <div>
              <div className="vk-input">
                <label htmlFor="guest-phone">{t("review.phone")}</label>
                <input
                  ref={phoneRef}
                  id="guest-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  maxLength={20}
                  value={phone}
                  aria-invalid={phoneProblem}
                  aria-describedby="phone-note"
                  onChange={(event) => setPhone(event.target.value)}
                  onBlur={() => phone && setLeft((now) => ({ ...now, phone: true }))}
                />
              </div>
              <p id="phone-note" className={phoneProblem ? "vk-input-problem" : "vk-input-note"}>
                {t(phoneProblem ? "review.phoneMissing" : "review.phoneHint")}
              </p>
            </div>
          </div>

          <fieldset className="vk-arrive">
            <legend>{t("review.arrive")}</legend>
            <div>
              {ARRIVALS.map((option) => (
                <label key={option}>
                  <input type="radio" name="arrival" checked={arrival === option} onChange={() => setArrival(option)} />
                  <span>{t(`arrival.${option}`)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="vk-input">
            <label htmlFor="guest-message">{t("review.message")}</label>
            <textarea
              id="guest-message"
              rows={3}
              maxLength={1000}
              placeholder={t("review.messageHint")}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>
        </section>

        <section className="vk-bk-card">
          <h2>{t("refund.title")}</h2>
          <RefundRule refundUntil={terms.refundUntil} today={today} />
        </section>

        {villa.rules.length > 0 && (
          <section className="vk-bk-card">
            <h2>{t("review.rules")}</h2>
            <ul className="vk-bk-list">{villa.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
          </section>
        )}
      </div>

      <aside className="vk-bk-side">
        <div className="vk-bk-card vk-bk-raised">
          <h2>{t("review.price")}</h2>
          <div aria-live="polite">
            {price.known ? (
              <>
                <dl className="vk-sum">
                  {parts.lines.map((line) => (
                    <div key={line.total / line.nights}>
                      <dt>
                        {t("review.nights", {
                          nights: i18n.plural("count.night", "count.nights", line.nights),
                          days: i18n.weekdays(line.days),
                        })}
                      </dt>
                      <dd>{money(line.total)}</dd>
                    </div>
                  ))}
                  {parts.extraTotal > 0 && (
                    <div>
                      <dt>{i18n.plural("review.extraGuest", "review.extraGuests", parts.extraGuests)}</dt>
                      <dd>{money(parts.extraTotal)}</dd>
                    </div>
                  )}
                  <div className="vk-sum-total">
                    <dt>{t("book.total")}</dt>
                    <dd key={price.total} className="vk-pop">{money(price.total)}</dd>
                  </div>
                </dl>
                {terms.advance === undefined ? (
                  <p className="vk-bk-box">{t("review.advanceUnknown")}</p>
                ) : (
                  <dl className="vk-sum vk-bk-box">
                    <div>
                      <dt>{t("review.whenConfirmed")}</dt>
                      <dd>{money(terms.advance)}</dd>
                    </div>
                    {rest > 0 && (
                      <div>
                        <dt>{terms.refundUntil ? t("review.by", { date: date(terms.refundUntil) }) : t("villa.payLater")}</dt>
                        <dd>{money(rest)}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </>
            ) : (
              <p className="vk-bk-box">
                {t(`book.unknown.${price.reason}`, {
                  n: villa.pricing?.guestsIncluded ?? villa.guests,
                  days: villa.pricing?.days ? i18n.weekdays(villa.pricing.days) : "",
                })}
              </p>
            )}
          </div>
          {error && (
            <div className="vk-error" role="alert">
              <p>{error}</p>
              <Link href={datesUrl}>{t("review.changeDates")}</Link>
            </div>
          )}
          {price.known && (
            <>
              <button type="submit" className="vk-pill vk-pill-red vk-bk-go" disabled={busy} aria-busy={busy}>
                {t(busy ? "review.sending" : "review.send")}
                {!busy && <Icon name="arrow" size={18} strokeWidth={1.8} />}
              </button>
              <p className="vk-bk-under">{t("review.nothingToday")}</p>
              {villa.rules.length > 0 && <p className="vk-bk-small">{t("review.agree")}</p>}
            </>
          )}
        </div>
      </aside>
    </form>
  );
}
