import type { ReactNode } from "react";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="container legal">
      <h1>{title}</h1>
      <p className="muted">Last updated {updated}</p>
      {children}
    </main>
  );
}
