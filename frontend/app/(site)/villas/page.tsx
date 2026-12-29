import type { Metadata } from "next";
import { Suspense } from "react";
import VillaBrowser from "@/components/villas/VillaBrowser";
import { fetchVillas } from "@/lib/api/villas-server";
import { summarize } from "@/lib/villas";
import "@/components/villas/villas.css";

export const metadata: Metadata = {
  title: "Villas in Nepal",
  description: "Whole villas in the hills and by the lakes of Nepal, with prices by group size and free dates.",
};

export default async function VillasPage() {
  const villas = await fetchVillas();
  if (!villas) throw new Error("The villas could not be loaded");
  return (
    <Suspense>
      <VillaBrowser villas={villas.map(summarize)} />
    </Suspense>
  );
}
