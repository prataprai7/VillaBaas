import { notFound } from "next/navigation";
import Requests from "@/components/host/Requests";
import { requireHost } from "@/lib/api/host-server";

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const host = await requireHost(`/host/requests/${encodeURIComponent(id)}`);
  if (!host) return null;
  if (!host.bookings.some((b) => b._id === id)) notFound();
  return <Requests host={host} openId={id} />;
}
