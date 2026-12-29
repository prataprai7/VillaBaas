import { redirect } from "next/navigation";
import ClosedTrip from "@/components/booking/ClosedTrip";
import RequestSent from "@/components/booking/RequestSent";
import TripDetails from "@/components/booking/TripDetails";
import { fetchBooking } from "@/lib/api/bookings-server";
import { getServerUser } from "@/lib/api/server-cookies";
import { fetchVillaOf } from "@/lib/api/villas-server";
import { waitsForPayment } from "@/lib/trips";
import { summarize } from "@/lib/villas";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ booked?: string }>;
}

/** One stay. What the page shows depends on where the booking is. */
export default async function TripPage({ params, searchParams }: Props) {
  const [{ id }, { booked }] = await Promise.all([params, searchParams]);
  const booking = await fetchBooking(id, `/trips/${id}`);
  if (waitsForPayment(booking)) redirect(`/trips/${id}/pay`);

  const [villa, user] = await Promise.all([fetchVillaOf(booking.villaId), getServerUser()]);
  const photo = villa ? summarize(villa).img : booking.image;

  if (booking.stage === "requested" && booking.request) {
    return <RequestSent booking={{ ...booking, request: booking.request }} photo={photo} email={String(user?.email ?? "")} />;
  }
  if (["declined", "expired", "cancelled"].includes(booking.stage)) {
    return <ClosedTrip booking={booking} photo={photo} />;
  }
  return <TripDetails booking={booking} villa={villa} photo={photo} justBooked={booked === "1" && booking.stage === "booked"} />;
}
