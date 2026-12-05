import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../app.css";
import "../inbox.css";

// The token is in the address, so keep it out of search engines and out of
// the Referer header sent to any other site.
export const metadata: Metadata = { title: "Approve reply", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function ApproveLayout({ children }: { children: ReactNode }) {
  return children;
}
