import Link from "next/link";
import { redirect } from "next/navigation";
import BookingHead from "@/components/booking/BookingHead";
import VillaEditor from "@/components/host/VillaEditor";
import VillaNav from "@/components/host/VillaNav";
import Icon from "@/components/site/Icon";
import { fetchHost, fetchListings, fetchOwnVilla } from "@/lib/api/host-server";
import { getI18n } from "@/lib/i18n/server";
import { ALL_AMENITIES } from "@/lib/listing";
import { withNext } from "@/lib/next-path";

interface Props {
  searchParams: Promise<{ villa?: string | string[] }>;
}

export default async function VillaPage({ searchParams }: Props) {
  const [host, query, { t, content }] = await Promise.all([fetchHost(), searchParams, getI18n()]);
  if (host === "login") redirect(withNext("/login", "/host/villa"));
  const listings = await fetchListings();

  if (host === "none") {
    if (listings.length > 0) redirect(`/host/listing?id=${listings[0]._id}`);
    return (
      <section className="vk-message">
        <h1>{t("host.noVilla")}</h1>
        <p>{t("host.noVillaText")}</p>
        <Link className="vk-pill vk-pill-red" href="/host/listing">
          {t("add.title")}
          <Icon name="arrow" size={18} strokeWidth={1.8} />
        </Link>
      </section>
    );
  }

  const { _id } = host.villas.find((v) => v._id === query.villa) ?? host.villas[0];
  const villa = await fetchOwnVilla(_id);
  const labels = Object.fromEntries([...ALL_AMENITIES, ...villa.amenities!].map((item) => [item, content(item)]));
  return (
    <>
      <BookingHead title={t("host.villa")} lead={t("edit.lead")} />
      <div className="vk-host-calendar">
        <VillaNav villas={host.villas} listings={listings} current={_id} />
        <VillaEditor key={_id} villa={villa} labels={labels} />
      </div>
    </>
  );
}
