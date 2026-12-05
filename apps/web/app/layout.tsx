import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Reviewiro",
  description: "Reply warmly. Reveal nothing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: "Inter, system-ui, sans-serif",
          background: "#F7F6F3",
          color: "#1B2421",
        }}
      >
        {children}
      </body>
    </html>
  );
}
