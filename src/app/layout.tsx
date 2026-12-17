import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter } from "next/font/google";
import { Shell } from "@/components/shell/shell";
import { Toaster } from "@/components/ui/sonner";
import { siteUrl } from "@/lib/routes";
import { getSession } from "@/lib/session";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const bangla = Hind_Siliguri({ variable: "--font-bangla", subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Jotno: offline-first AI copilot for community health workers",
  description: "Speak once in Bangla. Agents fill the register, catch danger signs and arrange referral; the health worker decides.",
  openGraph: { siteName: "Jotno", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0F766E", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en" className={`${inter.variable} ${bangla.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Shell role={session?.role ?? null}>{children}</Shell>
        <Toaster richColors theme="light" position="top-center" />
      </body>
    </html>
  );
}
