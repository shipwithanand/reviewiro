import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { site } from "@/lib/site";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import "./globals.css";
import "./visuals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Reviewiro: privacy-safe replies to your Google reviews",
    template: "%s · Reviewiro",
  },
  description: site.description,
  openGraph: {
    title: "Reviewiro: Reply warmly. Reveal nothing.",
    description: site.description,
    siteName: "Reviewiro",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
