import { redirect } from "next/navigation";
import BookingHead from "@/components/booking/BookingHead";
import CheckingListing from "@/components/host/CheckingListing";
import ListingForm from "@/components/host/ListingForm";
import VillaNav from "@/components/host/VillaNav";
import { fetchHost, fetchListings } from "@/lib/api/host-server";
import { getServerUser } from "@/lib/api/server-cookies";
import { getI18n } from "@/lib/i18n/server";
import { ALL_AMENITIES } from "@/lib/listing";
import { withNext } from "@/lib/next-path";

interface Props {
  /**
   * `id` is the villa. `new` stands for one that wasn't saved yet when the
   * form opened, and stays in the address, so that the form stays the same one.
   */
  searchParams: Promise<Record<"id" | "new", string | string[] | undefined>>;
}

export default async function ListingPage({ searchParams }: Props) {
  const [host, query, i18n, user] = await Promise.all([fetchHost(), searchParams, getI18n(), getServerUser()]);
  if (host === "login") redirect(withNext("/login", "/host/listing"));
  const { t } = i18n;
  const listings = await fetchListings();

  const listing = listings.find((l) => l._id === query.id);
  if (query.id && !listing) redirect("/host/villa"); // it is on the site now, or deleted
  if (!query.id && !query.new) {
    const unfinished = listings.find((l) => l.state !== "sent");
    redirect(unfinished ? `/host/listing?id=${unfinished._id}` : `/host/listing?new=${listings.length + 1}`);
  }

  const villas = host === "none" ? [] : host.villas;
  const others = listings.filter((l) => l !== listing);
  const nav = (villas.length > 0 || others.length > 0 || listing?.state === "sent") && (
    <VillaNav villas={villas} listings={listings} current={listing?._id} />
  );

  if (listing?.state === "sent") {
    return (
      <>
        <BookingHead
          title={t("add.checking", { name: listing.name ?? t("add.unnamed") })}
          lead={t("add.checkingLead", { when: i18n.moment(listing.sentAt!) })}
        />
        <div className="vk-host-calendar">
          {nav}
          <CheckingListing listing={listing} />
        </div>
      </>
    );
  }
  return (
    <>
      <BookingHead title={t("add.title")} lead={t("add.lead")} />
      <div className="vk-host-calendar">
        {nav}
        <ListingForm
          key={query.new ? `new ${query.new}` : listing!._id}
          listing={listing}
          ownerName={[user?.firstName, user?.lastName].filter(Boolean).join(" ")}
          labels={Object.fromEntries(ALL_AMENITIES.map((item) => [item, i18n.content(item)]))}
        />
      </div>
    </>
  );
}
