import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../app.css";
import "../inbox.css";

export const metadata: Metadata = { title: "Reviews", robots: { index: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
