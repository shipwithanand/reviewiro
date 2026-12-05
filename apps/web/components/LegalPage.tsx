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
    <main>
      <div className="page-top legal-top">
        <div className="container">
          <h1>{title}</h1>
          <p>Last updated {updated}</p>
        </div>
      </div>
      <div className="container legal">{children}</div>
    </main>
  );
}
