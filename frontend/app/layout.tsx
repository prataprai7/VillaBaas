import type { Metadata } from "next";
import { AuthProvider } from "@/lib/contexts/AuthContext";

// Set by Vercel. Shared links need the full address of their picture.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(productionHost ? `https://${productionHost}` : "http://localhost:3000"),
  title: { default: "VillaKhoj, villas in Nepal", template: "%s | VillaKhoj" },
  description: "Find a whole villa for your group among Nepal’s hills and lakesides.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, minHeight: "100vh" }}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}