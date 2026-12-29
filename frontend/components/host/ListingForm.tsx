"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import { addPhoto, deleteListing, saveListing, sendListing } from "@/lib/actions/listing-action";
import type { HostAnswer } from "@/lib/api/host-server";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { draftOfListing, findProblems, includedOf, Listing, listingBody, MIN_PHOTOS, SECTIONS, VillaDraft } from "@/lib/listing";
import PriceFields from "./PriceFields";
import AmenitiesSection from "./villa-form/AmenitiesSection";
import ContactSection from "./villa-form/ContactSection";
import FormSection, { Change } from "./villa-form/FormSection";
import PhotosSection from "./villa-form/PhotosSection";
import PlaceSection from "./villa-form/PlaceSection";
import { explain, goTo, goToFirst } from "./villa-form/problems";
import RoomsSection from "./villa-form/RoomsSection";
import RulesSection from "./villa-form/RulesSection";
import TermsSection from "./villa-form/TermsSection";

const SAVE_AFTER_MS = 1200;
const SAY_SAVED_MS = 4000;

interface Props {
  /** Missing for a villa nobody has filled anything in for yet. */
  listing?: Listing;
  ownerName: string;
  /** What is there, in the visitor's language. */
  labels: Record<string, string>;
}

/** A new villa. It is kept while the host types, and goes to the team when everything is there. */
export default function ListingForm({ listing, ownerName, labels }: Props) {
  const i18n = useI18n();
  const { t, server } = i18n;
  const [draft, setDraft] = useState(() => draftOfListing(listing, ownerName));
  const [status, setStatus] = useState<"" | "saving" | "saved" | "failed">("");
  const [hasId, setHasId] = useState(Boolean(listing));
  const [showAll, setShowAll] = useState(false);
  const [asksDelete, setAsksDelete] = useState(false);
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();

  // What the saving below works with, which can take longer than the next change.
  const id = useRef(listing?._id);
  const latest = useRef(draft);
  const saved = useRef(JSON.stringify(listingBody(draft)));
  const running = useRef<Promise<boolean> | null>(null);
  const isGone = useRef(false);

  const say = useCallback((answer: HostAnswer) => {
    if (!answer.ok) setError(answer.message ? server(answer.message) : t("bk.failed"));
  }, [server, t]);

  /** Saves what isn't saved yet. With `start`, also a villa that is still empty, because photos need one. */
  const save = useCallback(
    (start = false): Promise<boolean> =>
      (running.current ??= (async () => {
        try {
          for (;;) {
            const body = listingBody(latest.current);
            const text = JSON.stringify(body);
            if (isGone.current || (text === saved.current && !(start && !id.current))) return true;
            setStatus("saving");
            const answer = await saveListing(id.current, body).catch((): HostAnswer & { id?: string } => ({ ok: false }));
            if (answer.id && !id.current) {
              id.current = answer.id;
              setHasId(true);
              // So that coming back to this address opens the same villa.
              const address = new URL(window.location.href);
              address.searchParams.set("id", answer.id);
              if (address.pathname === "/host/listing") window.history.replaceState(null, "", address);
            }
            if (!answer.ok) {
              setStatus("failed");
              say(answer);
              return false;
            }
            saved.current = text;
            setStatus("saved");
            setError("");
          }
        } finally {
          running.current = null;
        }
      })()),
    [say]
  );

  const change: Change = useCallback((part) => {
    latest.current = { ...latest.current, ...(typeof part === "function" ? part(latest.current) : part) };
    setDraft(latest.current);
  }, []);

  useEffect(() => {
    const timer = setTimeout(save, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [draft, save]);

  // It would stay in the way of the form.
  useEffect(() => {
    if (status !== "saved") return;
    const timer = setTimeout(() => setStatus(""), SAY_SAVED_MS);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    const isOpen = () => !isGone.current && JSON.stringify(listingBody(latest.current)) !== saved.current;
    const warn = (event: BeforeUnloadEvent) => isOpen() && event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (isOpen()) void save(); // on the way to another page
    };
  }, [save]);

  const upload = async (photo: Blob): Promise<HostAnswer<{ url: string }>> => {
    if (!id.current) {
      await save(true);
      // A save that was already on its way may not have started a villa.
      if (!id.current && !(await save(true))) return { ok: false };
    }
    if (!id.current) return { ok: false };
    const form = new FormData();
    form.set("photo", photo, "photo.jpg");
    return addPhoto("listings", id.current, form);
  };

  const problems = findProblems(draft, true);
  const missing = Object.keys(problems).length;
  const shown = showAll ? explain(problems, i18n) : {};
  const section = { draft, change, problems: shown, isNew: true };

  const send = () => {
    setError("");
    setShowAll(true);
    if (missing > 0) return void requestAnimationFrame(() => goToFirst(problems));
    startWork(async () => {
      if (!(await save()) || !id.current) return;
      const answer = await sendListing(id.current).catch((): HostAnswer => ({ ok: false }));
      if (answer.ok) window.scrollTo(0, 0);
      else say(answer);
    });
  };
  const remove = () =>
    startWork(async () => {
      isGone.current = true;
      await running.current;
      const answer = await deleteListing(id.current!).catch((): HostAnswer => ({ ok: false }));
      if (answer.ok) return;
      isGone.current = false;
      say(answer);
    });

  return (
    <div className="vk-bk">
      <div className="vk-bk-main">
        {listing?.state === "changes" && listing.note && (
          <section className="vk-bk-note vk-form-note">
            <h2>{t("add.note")}</h2>
            <p>{listing.note}</p>
            <p className="vk-note">{t("add.noteText")}</p>
          </section>
        )}
        <PhotosSection {...section} upload={upload} />
        <PlaceSection {...section} />
        <RoomsSection {...section} />
        <AmenitiesSection {...section} labels={labels} />
        <FormSection name="prices" title={t("form.prices")} text={t("form.pricesText")}>
          <div className="vk-usual">
            <PriceFields
              id="form"
              values={{ ...draft, guestsIncluded: includedOf(draft) }}
              guests={draft.guests}
              problems={{ price: shown.price, weekendPrice: shown.weekendPrice, extraGuestPrice: shown.extraGuestPrice }}
              // Everyone stays everyone when the villa turns out to be bigger.
              onChange={(part) => change(part.guestsIncluded === draft.guests ? { ...part, guestsIncluded: 0 } : (part as Partial<VillaDraft>))}
            />
          </div>
        </FormSection>
        <RulesSection {...section} />
        <TermsSection {...section} />
        <ContactSection {...section} />
      </div>

      <aside className="vk-bk-side vk-host-side">
        <div className="vk-bk-card vk-bk-raised vk-form-todo">
          <h2>{t(missing > 0 ? "add.toDo" : "add.ready")}</h2>
          <ul>
            {SECTIONS.map(({ key, title, fields }) => {
              const done = !fields.some((field) => problems[field]);
              return (
                <li key={key} className={done ? "vk-form-done" : undefined}>
                  <a
                    href={`#form-${key}`}
                    onClick={(event) => {
                      event.preventDefault();
                      goTo(`form-${key}`);
                    }}
                  >
                    <i>{done && <Icon name="tick" size={16} strokeWidth={2.2} />}</i>
                    {t(title)}
                    <span className="vk-only-read">{t(done ? "add.done" : "add.missing")}</span>
                    {key === "photos" && !done && <small>{t("add.photosOf", { n: draft.photos.length, total: MIN_PHOTOS })}</small>}
                  </a>
                </li>
              );
            })}
          </ul>
          {error && <p className="vk-error" role="alert">{error}</p>}
          <button type="button" className="vk-pill vk-pill-red vk-bk-go" disabled={busy} aria-busy={busy} onClick={send}>
            {t(busy ? "add.sending" : "add.send")}
            <Icon name="arrow" size={18} strokeWidth={1.8} />
          </button>
          {showAll && missing > 0 ? <p className="vk-bk-under" role="status">{t("add.fix")}</p> : <p className="vk-bk-under vk-note">{t("add.sendText")}</p>}
        </div>
        {hasId && (
          asksDelete ? (
            <div className="vk-cancel" role="group" aria-label={t("add.deleteAsk")}>
              <p>{t("add.deleteAsk")}</p>
              <div>
                <button type="button" className="vk-pill vk-pill-ink" disabled={busy} onClick={remove}>{t("add.deleteYes")}</button>
                <button type="button" className="vk-pill vk-pill-line" disabled={busy} autoFocus onClick={() => setAsksDelete(false)}>{t("add.keep")}</button>
              </div>
            </div>
          ) : (
            <button type="button" className="vk-text-button vk-form-delete" onClick={() => setAsksDelete(true)}>{t("add.delete")}</button>
          )
        )}
      </aside>

      <p className={`vk-form-status${status === "failed" ? " vk-form-status-failed" : ""}`} role="status">
        {status === "saving" && t("host.saving")}
        {status === "saved" && <><Icon name="tick" size={18} />{t("add.saved")}</>}
        {status === "failed" && t("add.unsaved")}
      </p>
    </div>
  );
}
