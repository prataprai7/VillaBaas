"use client";

import { FormEvent, useState, useTransition } from "react";
import { blockNights, HostAnswer, openNights } from "@/lib/actions/host-action";
import { BLOCK_REASONS, BlockReason, hostGets, HostVilla, readAmount } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { guestCount } from "@/lib/villas";
import HostField from "./HostField";

export const LOWEST_PRICE = 1000;
export const HIGHEST_PRICE = 1_000_000;
export const isPrice = (amount: number | null): amount is number => amount !== null && amount >= LOWEST_PRICE && amount <= HIGHEST_PRICE;

interface Props {
  title: string;
  villa: HostVilla;
  nights: string[];
  /** Some nights in between belong to guests. */
  skipped: boolean;
  /** Why they are blocked, when all of them are. */
  blockedFor?: BlockReason;
  prices: (number | undefined)[];
  /** One of the nights has a price of its own. */
  hasOwn: boolean;
  feePercent: number;
  onSaved: () => void;
  onClear: () => void;
}

/** What happens with the chosen nights: open for guests at a price, or blocked. */
export default function NightsPanel(props: Props) {
  const i18n = useI18n();
  const { t, number, money, server } = i18n;
  const { villa, nights, prices, blockedFor } = props;
  const samePrice = prices.every((price) => price === prices[0]) ? prices[0] : undefined;

  const [open, setOpen] = useState(!blockedFor);
  const [price, setPrice] = useState(samePrice ? number(samePrice) : "");
  const [problem, setProblem] = useState("");
  const [error, setError] = useState("");
  const [busy, startWork] = useTransition();
  const amount = readAmount(price);

  const send = (work: () => Promise<HostAnswer>) =>
    startWork(async () => {
      setError("");
      const answer = await work().catch((): HostAnswer => ({ ok: false }));
      if (answer.ok) props.onSaved();
      else setError(answer.message ? server(answer.message) : t("bk.failed"));
    });

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!open) {
      const reason = new FormData(event.currentTarget).get("reason") as BlockReason;
      return send(() => blockNights(villa._id, nights, reason));
    }
    // An empty box leaves each night the price it has.
    const isKept = price.trim() === "" && prices.every(Boolean);
    if (!isKept && !isPrice(amount)) {
      setProblem(t("cal.priceProblem"));
      return void document.getElementById("night-price")?.focus();
    }
    send(() => openNights(villa._id, nights, isKept ? undefined : amount!));
  };

  return (
    <form onSubmit={save} noValidate>
      <h2>{props.title}</h2>
      <p className="vk-bk-text">
        {i18n.plural("count.night", "count.nights", nights.length)}
        {props.skipped && <><br />{t("cal.skipped")}</>}
      </p>
      <fieldset className="vk-arrive">
        <legend className="vk-only-read">{t("cal.state")}</legend>
        <div>
          <label>
            <input type="radio" name="state" checked={open} onChange={() => setOpen(true)} />
            <span>{t("cal.open")}</span>
          </label>
          <label>
            <input type="radio" name="state" checked={!open} onChange={() => setOpen(false)} />
            <span>{t("cal.isBlocked")}</span>
          </label>
        </div>
      </fieldset>
      {open ? (
        <>
          <HostField
            id="night-price"
            label={t("cal.price", { guests: guestCount(villa.pricing?.guestsIncluded ?? villa.guests, i18n) })}
            value={price}
            placeholder={samePrice === undefined && prices.some(Boolean) ? t("cal.priceDiffers") : undefined}
            problem={problem || undefined}
            onChange={(event) => {
              setPrice(event.target.value);
              setProblem("");
            }}
          />
          <dl className="vk-sum vk-nights-get">
            <div><dt>{t("cal.youGet")}</dt><dd>{amount ? money(hostGets(amount, props.feePercent)) : "–"}</dd></div>
          </dl>
          {props.hasOwn && (
            <button type="button" className="vk-text-button" disabled={busy} onClick={() => send(() => openNights(villa._id, nights, "usual"))}>
              {t("cal.usual")}
            </button>
          )}
        </>
      ) : (
        <fieldset className="vk-arrive">
          <legend>{t("cal.why")}</legend>
          <div>
            {BLOCK_REASONS.map((reason) => (
              <label key={reason}>
                <input type="radio" name="reason" value={reason} defaultChecked={reason === (blockedFor ?? "own")} />
                <span>{t(`cal.why.${reason}`)}</span>
              </label>
            ))}
          </div>
          <p className="vk-note">{t("cal.whyText")}</p>
        </fieldset>
      )}
      {error && <p className="vk-error" role="alert">{error}</p>}
      <button type="submit" className="vk-pill vk-pill-red vk-bk-go" disabled={busy} aria-busy={busy}>{t(busy ? "host.saving" : "host.save")}</button>
      <p className="vk-bk-under">
        <button type="button" className="vk-text-button" disabled={busy} onClick={props.onClear}>{t("cal.clear")}</button>
      </p>
    </form>
  );
}
