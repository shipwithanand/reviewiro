/** Shown while the check-up runs (a few seconds). The steps tick over with CSS. */
export function Checking({ phrase }: { phrase: string }) {
  const steps = [
    "Finding your Google profile",
    "Reading your category, hours and contact details",
    `Comparing you with the top 3 for “${phrase}” near you`,
    "Reading your website",
    "Writing your fixes in plain words",
  ];
  return (
    <div className="container cu-checking-wrap">
      <div className="card cu-checking" role="status" aria-live="polite">
        <p className="cu-small muted">Checking your profile…</p>
        <h1 className="cu-checking-title">This takes about 10 seconds</h1>
        <ol className="cu-steps">
          {steps.map((step, i) => (
            <li key={step} style={{ animationDelay: `${i * 1.4}s` }}>
              <span className="cu-step-icon" aria-hidden="true" />
              {step}
            </li>
          ))}
        </ol>
        <p className="cu-did-you-know">
          <strong>Did you know?</strong> 3 in 4 people only read reviews from the last 3 months.
        </p>
      </div>
    </div>
  );
}
