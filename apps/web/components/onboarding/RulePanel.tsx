import { INDUSTRIES, type Industry } from "@reviewiro/core";
import { businessTypeLabel, type RuleSummary } from "@/lib/onboarding/options";

/** The side panel on step 1: what replies will never say, and what they can. */
export function RulePanel({ industry, summary }: { industry: Industry | null; summary: RuleSummary | null }) {
  if (!industry || !summary) {
    return (
      <aside className="panel" aria-live="polite">
        <p className="ob-section-label">Rule pack</p>
        <p className="muted" style={{ fontSize: 14, lineHeight: "21px" }}>
          Pick your kind of business to see the rules your replies will follow. You can change it later in Settings.
        </p>
      </aside>
    );
  }
  const strict = INDUSTRIES[industry].pack === "strict";
  return (
    <aside className="panel" aria-live="polite">
      <p className="ob-section-label">Rule pack</p>
      <h2>{businessTypeLabel(industry)}</h2>
      <p className={`pack-label ${strict ? "pack-strict" : "pack-friendly"}`}>{summary.packLabel}</p>

      <h3>Replies will never</h3>
      <ul className="mini-list">
        {summary.never.map((rule) => (
          <li key={rule}>
            <span className="mark mark-no">!</span>
            {rule}
          </li>
        ))}
      </ul>

      <h3>Replies can</h3>
      <ul className="mini-list">
        {summary.can.map((rule) => (
          <li key={rule}>
            <span className="mark mark-yes">✓</span>
            {rule}
          </li>
        ))}
      </ul>

      <div className="example">
        <p className="ob-section-label">Example reply</p>“{summary.example}”
      </div>
    </aside>
  );
}
