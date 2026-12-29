import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import type { Listing } from "@/lib/listing";

const MOST_LISTINGS = 3; // like MOST_OPEN in backend/src/services/listing.service.ts

interface Props {
  villas: { _id: string; name: string }[];
  listings: Listing[];
  current?: string;
}

/** The host's villas, those still on their way, and a way to add one. */
export default async function VillaNav({ villas, listings, current }: Props) {
  const i18n = await getI18n();
  const { t } = i18n;
  if (villas.length + listings.length === 0) return null;
  const on = (id: string) => (id === current ? "true" : undefined);
  return (
    <nav className="vk-which vk-which-villa" aria-label={t("host.which")}>
      {villas.map((villa) => (
        <Link key={villa._id} href={`/host/villa?villa=${villa._id}`} aria-current={on(villa._id)}>{i18n.villa(villa.name)}</Link>
      ))}
      {listings.map((listing) => (
        <Link key={listing._id} href={`/host/listing?id=${listing._id}`} aria-current={on(listing._id)}>{listing.name || t("add.unnamed")}</Link>
      ))}
      {listings.length < MOST_LISTINGS && (
        <Link className="vk-which-add" href={`/host/listing?new=${listings.length + 1}`}>+ {t("add.another")}</Link>
      )}
    </nav>
  );
}
