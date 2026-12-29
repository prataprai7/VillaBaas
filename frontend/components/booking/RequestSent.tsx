import type { Booking } from "@/lib/api/bookings-api";
import { getI18n } from "@/lib/i18n/server";
import CancelBooking from "./CancelBooking";
import KeepFresh from "./KeepFresh";
import StayScene from "./StayScene";
import StaySummary from "./StaySummary";
import Timeline from "./Timeline";

interface Props {
  booking: Booking & { request: NonNullable<Booking["request"]> };
  photo: string;
  email: string;
}

/** The host hasn't answered yet. */
export default async function RequestSent({ booking, photo, email }: Props) {
  const { t, money, moment } = await getI18n();
  const { request, terms, totalPrice } = booking;
  return (
    <StayScene
      photo={photo}
      summary={<StaySummary booking={booking} amount={money(totalPrice)} amountLabel={t("sent.nothingPaid")} />}
    >
      <KeepFresh />
      <h1>{t("sent.title")}</h1>
      <p>{t("sent.lead", { email })}</p>
      <Timeline
        moments={[
          { state: "done", title: t("sent.you"), text: moment(request.sentAt) },
          { state: "now", title: t("sent.host"), text: t("sent.by", { when: moment(request.answerBy) }) },
          {
            state: "later",
            title: terms?.advance ? t("sent.pay", { amount: money(terms.advance) }) : t("sent.payAdvance"),
            text: t("sent.hold"),
          },
          { state: "later", title: t("sent.yours"), text: t("sent.yoursText") },
        ]}
      />
      <hr />
      <p className="vk-note">{t("sent.note")}</p>
      <CancelBooking id={booking._id} paid={0} refund={0} request />
    </StayScene>
  );
}
