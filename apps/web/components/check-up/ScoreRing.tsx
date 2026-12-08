/** A big ring with the score in the middle. Red under 40, amber under 70, green above. */
export function ScoreRing({ score, dark = false }: { score: number; dark?: boolean }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  const tone = score >= 70 ? "good" : score >= 40 ? "worth" : "fix";
  return (
    <div className={`cu-ring cu-ring-${tone}${dark ? " cu-ring-dark" : ""}`} role="img" aria-label={`Score ${score} out of 100`}>
      <svg viewBox="0 0 120 120" width="132" height="132" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="cu-ring-track" />
        <circle
          cx="60"
          cy="60"
          r={r}
          className="cu-ring-fill"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <span className="cu-ring-num">
        {score}
        <small>%</small>
      </span>
    </div>
  );
}
