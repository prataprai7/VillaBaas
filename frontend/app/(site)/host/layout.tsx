import type { Metadata } from "next";
import type { ReactNode } from "react";
import KeepFresh from "@/components/booking/KeepFresh";
import HostTabs from "@/components/host/HostTabs";
import { fetchHost } from "@/lib/api/host-server";
import { sortForHost } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import "@/components/booking/booking.css";
import "@/components/host/host.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("nav.hosting"), robots: { index: false } };
}

export default async function HostLayout({ children }: { children: ReactNode }) {
  const host = await fetchHost();
  if (host === "login") return children; // the page sends the visitor to log in

  if (host === "none") {
    const { t } = await getI18n();
    const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    return (
      <section className="vk-message">
        <h1>{t("host.none")}</h1>
        <p>{t("host.noneText")}</p>
        {contact && <a className="vk-pill vk-pill-red" href={`mailto:${contact}`}>{contact}</a>}
      </section>
    );
  }
  return (
    <div className="vk-host">
      <KeepFresh />
      <HostTabs waiting={sortForHost(host.bookings).waiting.length} />
      {children}
    </div>
  );
}
