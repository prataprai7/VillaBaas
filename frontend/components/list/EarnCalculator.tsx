"use client";

import { useState } from "react";
import { FEE_PERCENT } from "@/lib/fee";
import { hostGets } from "@/lib/host";
import { useI18n } from "@/lib/i18n/PreferencesProvider";

const PRICE = { min: 5_000, max: 60_000, step: 500 };
const NIGHTS = { min: 1, max: 30, step: 1 };

export default function EarnCalculator() {
  const i18n = useI18n();
  const { t, money } = i18n;
  const [price, setPrice] = useState(20_000);
  const [nights, setNights] = useState(8);
  const total = price * nights;
  const net = hostGets(total, FEE_PERCENT);

  const slider = (id: string, label: string, shown: string, value: number, range: typeof PRICE, set: (value: number) => void) => (
    <div className="vk-list-slider">
      <p><label htmlFor={id}>{label}</label><b>{shown}</b></p>
      <input
        id={id}
        type="range"
        {...range}
        value={value}
        aria-valuetext={shown}
        style={{ "--filled": `${((value - range.min) / (range.max - range.min)) * 100}%` } as React.CSSProperties}
        onChange={(event) => set(Number(event.target.value))}
      />
    </div>
  );

  return (
    <>
      <div>
        <h2>{t("owner.calc")}</h2>
        <p className="vk-lead">{t("owner.calcText")}</p>
        {slider("calc-price", t("owner.calcPrice"), money(price), price, PRICE, setPrice)}
        {slider("calc-nights", t("owner.calcNights"), i18n.plural("count.night", "count.nights", nights), nights, NIGHTS, setNights)}
      </div>
      <div className="vk-bk-card vk-list-result">
        <p>{t("owner.calcGet")}</p>
        <output htmlFor="calc-price calc-nights">{money(net)}</output>
        <dl className="vk-sum">
          <div><dt>{t("today.guestsPay")}</dt><dd>{money(total)}</dd></div>
          <div><dt>{t("req.fee", { n: FEE_PERCENT })}</dt><dd>−{money(total - net)}</dd></div>
        </dl>
        <p className="vk-bk-small">{t("owner.calcFree")}</p>
      </div>
    </>
  );
}
