"use client";

import StayCalendar from "@/components/site/StayCalendar";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { priceNight } from "@/lib/pricing";
import { useBooking } from "./BookingProvider";

export default function DatesSection() {
  const { t } = useI18n();
  const { villa, stay, setStay, guests, taken, takenFailed } = useBooking();

  const priceOf = (night: string) => {
    const price = priceNight(villa, night, guests);
    return price.known ? price.total : null;
  };
  const hasPrices = villa.price > 0 || Boolean(villa.nightPrices?.length);
  const hasGaps = villa.price > 0 && Boolean(villa.pricing?.days?.length) && !villa.pricing?.otherDaysPrice;

  return (
    <section id="dates" className="vk-villa-part">
      <h2>{t("villa.chooseDates")}</h2>
      <StayCalendar stay={stay} onChange={setStay} taken={taken} priceOf={hasPrices ? priceOf : undefined} />
      <div className="vk-legend">
        <span><i className="vk-legend-stay" />{t("villa.yourStay")}</span>
        <span><i className="vk-legend-booked" />{t("villa.booked")}</span>
        {hasPrices && <span>{t("villa.thousands")}</span>}
        <button type="button" className="vk-text-button" disabled={!stay.checkIn} onClick={() => setStay({ checkIn: "", checkOut: "" })}>
          {t("calendar.clear")}
        </button>
      </div>
      {hasGaps && <p className="vk-note">{t("villa.noPriceDay")}</p>}
      {takenFailed && <p className="vk-note" role="status">{t("villa.takenFailed")}</p>}
    </section>
  );
}
