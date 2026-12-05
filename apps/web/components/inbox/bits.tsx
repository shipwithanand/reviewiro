import type { ReplyIssue } from "@reviewiro/core";

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="stars" aria-label={`${rating} out of 5 stars`}>
      <span aria-hidden="true">{"★".repeat(rating)}</span>
      <span aria-hidden="true" className="stars-off">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}

/** "2 hours ago", "Yesterday", "3 days ago", "8 months ago". */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return minutes <= 1 ? "Just now" : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`;
  const years = Math.round(months / 12);
  return years === 1 ? "1 year ago" : `${years} years ago`;
}

/** The reply with the words the checker flagged marked. */
export function Highlighted({ text, issues, tone = "risk" }: { text: string; issues: ReplyIssue[]; tone?: "risk" | "held" }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  const sorted = [...issues].filter((i) => i.end > i.start).sort((a, b) => a.start - b.start);
  for (const issue of sorted) {
    if (issue.start < at) continue;
    if (issue.start > at) parts.push(text.slice(at, issue.start));
    parts.push(
      <mark key={`${issue.start}-${issue.rule}`} className={issue.severity === "warn" ? "hl hl-warn" : `hl hl-${tone}`} title={issue.message}>
        {text.slice(issue.start, issue.end)}
      </mark>,
    );
    at = issue.end;
  }
  parts.push(text.slice(at));
  return <span className="pre">{parts}</span>;
}

/** The checker's reasons, one per phrase, in plain words. */
export function IssueList({ issues }: { issues: ReplyIssue[] }) {
  const seen = new Set<string>();
  const unique = issues.filter((i) => {
    const key = `${i.match.toLowerCase()}|${i.rule}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return (
    <ul className="issue-list">
      {unique.map((issue) => (
        <li key={`${issue.start}-${issue.rule}`}>
          <span className="mark mark-no" aria-hidden="true">
            !
          </span>
          <span>
            {issue.match.trim() && issue.rule !== "empty" && issue.rule !== "too-long" ? <strong>“{issue.match.trim()}”</strong> : null}{" "}
            {issue.message}
          </span>
        </li>
      ))}
    </ul>
  );
}
