import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getI18n } from "@/lib/i18n/server";
import "@/components/villa/villa.css";
import "@/components/booking/booking.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("nav.trips"), robots: { index: false } };
}

export default function TripsLayout({ children }: { children: ReactNode }) {
  return children;
}
