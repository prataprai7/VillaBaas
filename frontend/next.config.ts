import type { NextConfig } from "next";
import { OPTIMIZED_IMAGE_HOSTS } from "./lib/image-hosts";

const nextConfig: NextConfig = {
    images: {
        remotePatterns: OPTIMIZED_IMAGE_HOSTS.map((hostname) => ({ protocol: "https" as const, hostname })),
    },
    experimental: {
        serverActions: {
            bodySizeLimit: "10mb",
        },
    },
    // Addresses from before the VillaKhoj pages, which visitors may have saved.
    async redirects() {
        return [
            { source: "/dashboard", destination: "/", permanent: false },
            { source: "/dashboard/villas", destination: "/villas", permanent: false },
            { source: "/dashboard/villas/:id/book", destination: "/villas/:id/book", permanent: false },
            { source: "/dashboard/villas/:id", destination: "/villas/:id", permanent: false },
            { source: "/dashboard/bookings/payment/khalti/return", destination: "/trips/payment", permanent: false },
            { source: "/dashboard/bookings/:path*", destination: "/trips", permanent: false },
        ];
    },
};

export default nextConfig;
