"use client";

import { useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import { takeListingBack } from "@/lib/actions/listing-action";
import type { HostAnswer } from "@/lib/api/host-server";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { draftOfListing, Listing } from "@/lib/listing";
import VillaPreview from "./villa-form/VillaPreview";

const CHECKS = ["add.check1", "add.check2", "add.check3"] as const;

/** A villa the team is looking at. It can't be changed until the host takes it back. */
export default function CheckingListing({ listing }: { listing: Listing }) {
  const { t, server } = useI18n();
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();

  const takeBack = () =>
    startWork(async () => {
      setError("");
      const answer = await takeListingBack(listing._id).catch((): HostAnswer => ({ ok: false }));
      if (!answer.ok) setError(answer.message ? server(answer.message) : t("bk.failed"));
    });

  return (
    <div className="vk-bk">
      <section className="vk-bk-card">
        <h2>{t("add.checkingWhat")}</h2>
        <ul className="vk-form-checks">
          {CHECKS.map((key) => <li key={key}><i><Icon name="eye" size={20} /></i>{t(key)}</li>)}
        </ul>
        {error && <p className="vk-error" role="alert">{error}</p>}
        <div className="vk-form-back">
          <button type="button" className="vk-pill vk-pill-line" disabled={busy} aria-busy={busy} onClick={takeBack}>{t("add.takeBack")}</button>
          <p className="vk-note">{t("add.takeBackText")}</p>
        </div>
      </section>
      <aside className="vk-bk-side">
        <div className="vk-bk-card vk-bk-raised">
          <VillaPreview villa={draftOfListing(listing)} price={listing.prices?.price} />
        </div>
      </aside>
    </div>
  );
}
