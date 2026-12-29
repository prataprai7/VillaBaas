"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useState, useTransition } from "react";
import { approveListing, askForChanges } from "@/lib/actions/admin/listing-action";
import type { SentListing } from "@/lib/api/admin-listings";
import type { Result } from "@/lib/api/admin-server";
import { resolveImageUrl } from "@/lib/api/villas-api";
import { createI18n } from "@/lib/i18n/create-i18n";
import { telHref } from "@/lib/phone";
import ConfirmButton from "./ConfirmButton";

const { money, moment, time, weekdays, plural } = createI18n("en");
const EMAIL_FAILED = "The email did not go out, so please tell the host yourself.";

function describePrices({ prices, guests }: SentListing): string {
  const { price, weekendDays = [], weekendPrice, guestsIncluded = guests, extraGuestPrice } = prices;
  return [
    `${money(price!)} a night for up to ${plural("price.guest", "price.guests", guestsIncluded)}`,
    weekendDays.length > 0 && weekendPrice && `${money(weekendPrice)} on ${weekdays(weekendDays)}`,
    extraGuestPrice && `${money(extraGuestPrice)} for each extra guest`,
  ].filter(Boolean).join(", ");
}

interface ItemProps {
  listing: SentListing;
  /** What the team reads once this villa is off the list. */
  onDecided: (news: ReactNode) => void;
}

function ListingItem({ listing, onDecided }: ItemProps) {
  const { _id, name, where, account, sentAt } = listing;
  const [asks, setAsks] = useState(false);
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();

  const facts: [string, ReactNode][] = [
    ["Exact address", <a key="map" href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${listing.exactAddress}, ${where}` })}`} target="_blank" rel="noreferrer">{listing.exactAddress}</a>],
    ["Host", listing.hostName],
    ["Phone for guests", <a key="phone" href={telHref(listing.hostPhone)}>{listing.hostPhone}</a>],
    ["Account", account ? <a key="email" href={`mailto:${account.email}`}>{account.name}, {account.email}</a> : "Deleted"],
    ["Size", [
      plural("price.guest", "price.guests", listing.guests),
      plural("size.bedroom", "size.bedrooms", listing.rooms),
      plural("size.bed", "size.beds", listing.beds),
      plural("size.bathroom", "size.bathrooms", listing.baths),
    ].join(", ")],
    ["Prices", describePrices(listing)],
    ["Check in and out", `From ${time(listing.checkIn)}, by ${time(listing.checkOut)}`],
    ["Paying", `${listing.advancePercent}% books it, full refund until ${listing.refundDays} days before`],
    ["What’s there", listing.amenities.join(", ")],
    ["House rules", listing.houseRules.join(". ")],
  ];

  const approve = async (): Promise<Result> => {
    const result = await approveListing(_id, sentAt);
    if (!result.ok) return result;
    onDecided(<>{name} is on the site. <Link href={`/villas/${result.data.villaId}`}>See its page</Link>. {result.data.emailSent ? "The host got an email." : EMAIL_FAILED}</>);
    return { ok: true, data: undefined };
  };
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const note = String(new FormData(event.currentTarget).get("note")).trim();
    startWork(async () => {
      const result = await askForChanges(_id, sentAt, note);
      if (!result.ok) return setError(result.message);
      onDecided(`${name} went back to the host. ${result.data.emailSent ? "They got your note by email." : EMAIL_FAILED}`);
    });
  };

  return (
    <li className="ab-item">
      <div className="ab-head">
        <div>
          <h3>{name}</h3>
          <p>{where}</p>
        </div>
        <span className="ab-stage ab-requested">Sent {moment(sentAt)}</span>
      </div>
      <ul className="ab-photos" aria-label={`Photos of ${name}`}>
        {listing.photos.map((photo, i) => (
          <li key={photo}>
            <a href={resolveImageUrl(photo)} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element -- Photo.tsx belongs to the public pages' look */}
              <img src={resolveImageUrl(photo)} alt={i === 0 ? "Cover photo" : `Photo ${i + 1}`} loading="lazy" />
            </a>
          </li>
        ))}
      </ul>
      <p className="ab-about">{listing.description}</p>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {asks ? (
        <form className="ab-form" onSubmit={send}>
          <label className="ab-wide">
            What should the host change? They get this text as you write it.
            <textarea name="note" rows={4} required minLength={5} maxLength={1000} autoFocus />
          </label>
          {error && <p className="ab-error" role="alert">{error}</p>}
          <div className="ab-actions">
            <button type="submit" className="ab-button ab-dark" disabled={busy}>{busy ? "Sending…" : "Send to the host"}</button>
            <button type="button" className="ab-button" disabled={busy} onClick={() => setAsks(false)}>Go back</button>
          </div>
        </form>
      ) : (
        <div className="ab-actions">
          <ConfirmButton
            label="Put it on the site"
            question={`Did you check the photos, the address and that ${listing.hostName} may rent it out? Guests can ask for dates right away.`}
            yes="Yes, put it on the site"
            onYes={approve}
          />
          <button type="button" className="ab-button" onClick={() => setAsks(true)}>Ask for changes</button>
        </div>
      )}
    </li>
  );
}

/** Villas that hosts sent, the longest waiting first. */
export default function ListingChecks({ listings }: { listings: SentListing[] }) {
  const [news, setNews] = useState<ReactNode>(null);
  return (
    <div className="ab">
      <h2>New villas</h2>
      <p className="ab-lead">Hosts filled these in themselves. Call the host and check that the photos, the address and the right to rent it out are real before it goes on the site.</p>
      <p className={news ? "ab-news" : undefined} role="status">{news}</p>
      {listings.length === 0 ? (
        <p className="ab-empty">Nothing to check. Villas show up here when a host sends one.</p>
      ) : (
        <ul className="ab-listings">{listings.map((listing) => <ListingItem key={listing._id} listing={listing} onDecided={setNews} />)}</ul>
      )}
    </div>
  );
}
