"use client";

import { Analytics } from "@vercel/analytics/next";
import { cleanAnalyticsUrl } from "@/lib/analytics/clean-url";

/** Cookie-free page counts from Vercel, with secrets stripped from every address. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: cleanAnalyticsUrl(event.url) })} />;
}
