import type { Metadata } from "next";
import type { ReactNode } from "react";
import KeepFresh from "@/components/booking/KeepFresh";
import HostPage from "@/components/host/HostPage";
import HostTabs from "@/components/host/HostTabs";
import { fetchHost } from "@/lib/api/host-server";
import { sortForHost } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import "@/components/booking/booking.css";
import "@/components/host/host.css";
import "@/components/host/earnings.css";
import "@/components/host/villa-form/villa-form.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("nav.hosting"), robots: { index: false } };
}

export default async function HostLayout({ children }: { children: ReactNode }) {
  const host = await fetchHost();
  if (host === "login") return children; // the page sends the visitor to log in

  // Without a villa on the site there is only the one they are adding.
  const isHost = host !== "none";
  return (
    <div className="vk-host">
      <KeepFresh />
      <HostTabs isHost={isHost} waiting={isHost ? sortForHost(host.bookings).waiting.length : 0} />
      <HostPage>{children}</HostPage>
    </div>
  );
}
