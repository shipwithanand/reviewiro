/**
 * "What happens next": setup, the trial and day 15, in plain words.
 * Shown on the home page and the pricing page.
 */
const moments = [
  {
    when: "Day 1",
    title: "Set up in about five minutes",
    body: "Pick your type of business, your tone and how you sign off. Then connect your Google Business Profile with Google’s own sign-in. We never see your password.",
  },
  {
    when: "Days 1 to 14",
    title: "Approve replies as reviews come in",
    body: "Each new review lands in your email with a safe draft. Tap Approve and post, or change a few words first. Nothing posts without you.",
  },
  {
    when: "Day 15",
    title: "You choose what happens",
    body: "Pick a plan to keep going, or move to Free with 10 replies a month. There’s no card on file, so nothing is charged unless you choose a plan.",
  },
];

export function TrialTimeline({ heading = "What happens when your spot opens" }: { heading?: string }) {
  return (
    <div className="trial">
      <div className="section-head">
        <p className="label">Your free trial</p>
        <h2>{heading}</h2>
        <p>Every paid plan starts with 14 days free, no card needed.</p>
      </div>
      <ol className="trial-list">
        {moments.map((m) => (
          <li className="card trial-item" key={m.when}>
            <span className="trial-when">{m.when}</span>
            <h3>{m.title}</h3>
            <p>{m.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
