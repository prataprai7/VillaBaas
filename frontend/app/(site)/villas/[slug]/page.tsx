import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import Icon from "@/components/site/Icon";
import VillaCard from "@/components/site/VillaCard";
import Amenities from "@/components/villa/Amenities";
import BeforeYouBook from "@/components/villa/BeforeYouBook";
import BookingCard from "@/components/villa/BookingCard";
import { BookingProvider } from "@/components/villa/BookingProvider";
import DatesSection from "@/components/villa/DatesSection";
import Gallery from "@/components/villa/Gallery";
import Overview from "@/components/villa/Overview";
import PipalFloorPlan from "@/components/villa/PipalFloorPlan";
import PipalQuote from "@/components/villa/PipalQuote";
import ShareButton from "@/components/villa/ShareButton";
import VillaLocation from "@/components/villa/VillaLocation";
import { resolveImageUrl } from "@/lib/api/villas-api";
import { fetchVilla, fetchVillas } from "@/lib/api/villas-server";
import { readStay } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import { describePrice, describeRating, placeName, summarize, VillaSummary } from "@/lib/villas";
import "@/components/villa/villa.css";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const loadVilla = cache(fetchVilla);
const PIPAL = "pipal-tree-mountain-villa";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const villa = await loadVilla((await params).slug);
  if (!villa) return {};
  const image = resolveImageUrl(villa.photos?.[0]?.url || villa.img);
  return {
    title: villa.name,
    description: villa.description,
    openGraph: { title: villa.name, description: villa.description, images: [image] },
  };
}

/** Villas in the same place come first. */
function pickOthers(villas: VillaSummary[], current: VillaSummary): VillaSummary[] {
  const others = villas.filter((v) => v.id !== current.id);
  return [...others.filter((v) => v.place === current.place), ...others.filter((v) => v.place !== current.place)].slice(0, 3);
}

export default async function VillaPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [villa, villas, i18n, query] = await Promise.all([loadVilla(slug), fetchVillas(), getI18n(), searchParams]);
  if (!villa) notFound();

  const { t } = i18n;
  const summary = summarize(villa);
  const name = i18n.villa(villa.name);
  const rating = describeRating(summary, i18n);
  const others = pickOthers((villas ?? []).map(summarize), summary);
  const photos = (villa.photos?.length ? villa.photos : [villa.img, ...villa.additionalImages].map((url) => ({ url, caption: "" })))
    .map((photo) => ({ url: photo.url, caption: i18n.content(photo.caption) }));

  const text = (value?: string | string[]) => (typeof value === "string" ? value : "");
  const wantedGuests = Number(text(query.guests));
  const usualGuests = Math.min(villa.pricing?.guestsIncluded ?? 2, villa.guests);

  return (
    <BookingProvider
      villa={{ id: villa._id, href: summary.href, name: villa.name, price: villa.price, pricing: villa.pricing, nightPrices: villa.nightPrices, guests: villa.guests }}
      initialStay={readStay(text(query.checkIn), text(query.checkOut))}
      initialGuests={Number.isInteger(wantedGuests) && wantedGuests > 0 ? Math.min(wantedGuests, villa.guests) : usualGuests}
    >
      <div className="vk-villa">
        <nav className="vk-crumbs" aria-label={t("villa.breadcrumb")}>
          <Link href="/villas">{t("nav.villas")}</Link>
          {summary.place && <Link href={`/villas?place=${summary.place}`}>{i18n.place(placeName(summary.place))}</Link>}
          <span aria-current="page">{name}</span>
        </nav>

        <header className="vk-villa-head">
          <div>
            <h1>{name}</h1>
            <p>
              <span><Icon name="pin" size={20} />{i18n.place(summary.area)}</span>
              {rating && <span>{rating}</span>}
            </p>
          </div>
          <ShareButton title={name} />
        </header>

        <div className="vk-villa-columns">
          <div className="vk-villa-main">
            <Gallery photos={photos} />
            <Overview villa={villa} />
            {villa.slug === PIPAL && <PipalFloorPlan />}
            <Amenities villa={villa} />
            <DatesSection />
            <VillaLocation villa={villa} summary={summary} />
          </div>
          <BookingCard price={describePrice(summary, i18n)} />
        </div>
      </div>

      <BeforeYouBook villa={villa} />
      {villa.slug === PIPAL && <PipalQuote />}

      {others.length > 0 && (
        <section className="vk-section">
          <div className="vk-section-head">
            <h2>{t("villa.others")}</h2>
            <p>{t("list.note")}</p>
          </div>
          <div className="vk-others">
            {others.map((other) => <VillaCard key={other.id} villa={other} sizes="(max-width: 760px) 100vw, 33vw" />)}
          </div>
        </section>
      )}
    </BookingProvider>
  );
}
