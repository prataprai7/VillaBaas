import Requests from "@/components/host/Requests";
import { requireHost } from "@/lib/api/host-server";

export default async function RequestsPage() {
  const host = await requireHost("/host/requests");
  return host && <Requests host={host} />;
}
