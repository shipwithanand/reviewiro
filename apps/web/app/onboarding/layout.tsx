import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../app.css";

export const metadata: Metadata = { title: "Set up", robots: { index: false } };

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return children;
}
