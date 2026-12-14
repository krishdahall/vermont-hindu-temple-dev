import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Vermont Hindu Temple", template: "%s | Vermont Hindu Temple" },
  description: "Explore Vermont Hindu Temple in the Greater Burlington Area. Find worship schedules, community events, pooja requests and visitor information.",
  applicationName: "Vermont Hindu Temple",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7f1d1d" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang={(await headers()).get("x-temple-locale")==="ne"?"ne":"en"} data-scroll-behavior="smooth"><body>{children}</body></html>;
}
