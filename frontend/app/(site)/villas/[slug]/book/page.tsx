import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BookingHead from "@/components/booking/BookingHead";
import ReviewForm from "@/components/booking/ReviewForm";
import { requireLogin } from "@/lib/api/bookings-server";
import { getServerUser } from "@/lib/api/server-cookies";
import { fetchVilla } from "@/lib/api/villas-server";
import { todayInNepal } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import { priceStay } from "@/lib/pricing";
import { readSearch, writeSearch } from "@/lib/search-query";
import { bedrooms, summarize } from "@/lib/villas";
import "@/components/booking/booking.css";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("review.title"), robots: { index: false } };
}

export default async function ReviewPage({ params, searchParams }: Props) {
  const [{ slug }, query, i18n] = await Promise.all([params, searchParams, getI18n()]);
  const { checkIn, checkOut, guests: wanted } = readSearch(new URLSearchParams(query));
  await requireLogin(`/villas/${slug}/book${writeSearch({ checkIn, checkOut, guests: wanted })}`);

  const [villa, user] = await Promise.all([fetchVilla(slug), getServerUser()]);
  if (!villa) notFound();

  const summary = summarize(villa);
  const guests = Math.min(wanted || villa.pricing?.guestsIncluded || 1, villa.guests);
  // Without dates or a price there is nothing to ask for yet. The villa page explains why.
  if (!checkIn || !priceStay(villa, checkIn, checkOut, guests).known) {
    redirect(`${summary.href}${writeSearch({ checkIn, checkOut, guests })}#dates`);
  }

  const { t } = i18n;
  return (
    <>
      <BookingHead
        back={{ href: `${summary.href}${writeSearch({ checkIn, checkOut, guests })}`, label: i18n.villa(villa.name) }}
        title={t("review.title")}
        lead={t("review.lead")}
        step={0}
      />
      <ReviewForm
        villa={{
          id: villa._id,
          href: summary.href,
          name: villa.name,
          price: villa.price,
          pricing: villa.pricing,
          nightPrices: villa.nightPrices,
          guests: villa.guests,
          terms: villa.terms,
          photo: summary.img,
          about: t("bk.wholeRooms", { area: i18n.place(summary.area), rooms: bedrooms(villa.rooms, i18n) }),
          rules: villa.houseRules.map(i18n.content),
        }}
        stay={{ checkIn, checkOut }}
        initialGuests={guests}
        guestName={[user?.firstName, user?.lastName].filter(Boolean).join(" ")}
        today={todayInNepal()}
      />
    </>
  );
}
