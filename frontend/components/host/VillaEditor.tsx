"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import TickButton from "@/components/site/TickButton";
import { addPhoto, saveVilla } from "@/lib/actions/listing-action";
import type { HostAnswer } from "@/lib/api/host-server";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { draftOfVilla, findProblems, OwnVilla, villaBody } from "@/lib/listing";
import AmenitiesSection from "./villa-form/AmenitiesSection";
import ContactSection from "./villa-form/ContactSection";
import type { Change } from "./villa-form/FormSection";
import PhotosSection from "./villa-form/PhotosSection";
import PlaceSection from "./villa-form/PlaceSection";
import { explain, goToFirst } from "./villa-form/problems";
import RoomsSection from "./villa-form/RoomsSection";
import RulesSection from "./villa-form/RulesSection";
import TermsSection from "./villa-form/TermsSection";
import VillaPreview from "./villa-form/VillaPreview";

interface Props {
  villa: OwnVilla;
  labels: Record<string, string>;
}

/** A villa that guests can see. Nothing changes for them until the host saves. */
export default function VillaEditor({ villa, labels }: Props) {
  const i18n = useI18n();
  const { t, server } = i18n;
  const [draft, setDraft] = useState(() => draftOfVilla(villa));
  const [saved, setSaved] = useState(() => JSON.stringify(villaBody(draft)));
  const [showAll, setShowAll] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [isTicking, setIsTicking] = useState(false);
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();
  const latest = useRef(draft);

  const text = JSON.stringify(villaBody(draft));
  const isChanged = text !== saved;

  useEffect(() => {
    if (!isChanged) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isChanged]);

  const change: Change = (part) => {
    latest.current = { ...latest.current, ...(typeof part === "function" ? part(latest.current) : part) };
    setDraft(latest.current);
    setIsDone(false);
  };
  const upload = async (photo: Blob) => {
    const form = new FormData();
    form.set("photo", photo, "photo.jpg");
    return addPhoto("villas", villa._id, form);
  };

  const problems = findProblems(draft, false);
  const section = { draft, change, problems: showAll ? explain(problems, i18n) : {}, isNew: false };

  const save = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setShowAll(true);
    if (Object.keys(problems).length > 0) return void requestAnimationFrame(() => goToFirst(problems));
    startWork(async () => {
      const answer = await saveVilla(villa._id, villaBody(draft)).catch((): HostAnswer => ({ ok: false }));
      if (answer.ok) {
        setSaved(text);
        setIsDone(true);
        setIsTicking(true);
      } else setError(answer.message ? server(answer.message) : t("bk.failed"));
    });
  };

  const button = (
    <TickButton type="submit" className="vk-pill-red" disabled={!isChanged} busy={busy} done={isTicking} onTicked={() => setIsTicking(false)} label={t("edit.save")} busyLabel={t("host.saving")} />
  );
  return (
    <form className="vk-bk" onSubmit={save} noValidate>
      <div className="vk-bk-main">
        <PhotosSection {...section} upload={upload} />
        <PlaceSection {...section} />
        <RoomsSection {...section} />
        <AmenitiesSection {...section} labels={labels} />
        <RulesSection {...section} />
        <TermsSection {...section} />
        <ContactSection {...section} />
      </div>

      <aside className="vk-bk-side">
        <div className="vk-bk-card vk-bk-raised vk-form-save">
          <VillaPreview villa={draft} price={villa.price} />
          {error && <p className="vk-error" role="alert">{error}</p>}
          {button}
          <p className="vk-saved" role="status">
            {isDone && !isChanged && <><Icon name="tick" size={18} />{t(villa.visible ? "edit.saved" : "edit.savedHidden")}</>}
          </p>
          <p className="vk-form-links">
            <Link className="vk-link" href={`/host/calendar?villa=${villa._id}`}>{t("edit.prices")}</Link>
            {villa.visible && <Link className="vk-link" href={`/villas/${villa.slug || villa._id}`}>{t("edit.open")}</Link>}
          </p>
        </div>
      </aside>

      {(isChanged || isTicking) && (
        <div className="vk-nights-bar vk-form-bar">
          <span>{isChanged && t("edit.unsaved")}</span>
          {button}
        </div>
      )}
    </form>
  );
}
