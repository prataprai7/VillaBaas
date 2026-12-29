import { notFound } from "next/navigation";
import { handleGetVillaById } from "@/lib/actions/admin/villa-action";
import { getVillaHost } from "@/lib/actions/admin/host-action";
import VillaForm from "../../../_components/VillaForm";
import VillaHost from "../../../_components/VillaHost";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [result, host] = await Promise.all([handleGetVillaById(id), getVillaHost(id)]);
    if (!result.success || !result.data) notFound();

    return (
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
            <a href="/admin/villas" style={{ fontSize: "0.78rem", color: "#aaa", textDecoration: "none", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                ← Back to villas
            </a>
            <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "2rem", fontWeight: 600, color: "#1a1a1a", margin: "1rem 0 2rem" }}>
                Edit Villa
            </h2>
            <VillaHost villaId={id} host={host.ok ? host.data : null} problem={host.ok ? undefined : host.message} />
            <VillaForm villa={result.data} />
        </div>
    );
}
