import BookingList from "../_components/BookingList";
import { listTeamBookings } from "@/lib/actions/admin/booking-action";
import { getServerUser } from "@/lib/api/server-cookies";
import { redirect } from "next/navigation";
import "../_components/bookings.css";

export default async function AdminBookingsPage() {
  // The API refuses everyone else as well.
  if ((await getServerUser())?.role !== "admin") redirect("/login?next=/admin/bookings");

  const result = await listTeamBookings();
  if (!result.ok) return <p className="ab-error" role="alert">{result.message}</p>;
  return <BookingList bookings={result.data} />;
}
