import ListingChecks from "../_components/ListingChecks";
import { listSentListings } from "@/lib/actions/admin/listing-action";
import { getServerUser } from "@/lib/api/server-cookies";
import { redirect } from "next/navigation";
import "../_components/bookings.css";

export default async function AdminListingsPage() {
  // The API refuses everyone else as well.
  if ((await getServerUser())?.role !== "admin") redirect("/login?next=/admin/listings");

  const result = await listSentListings();
  if (!result.ok) return <p className="ab-error" role="alert">{result.message}</p>;
  return <ListingChecks listings={result.data} />;
}
