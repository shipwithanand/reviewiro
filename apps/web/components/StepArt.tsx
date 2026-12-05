import type { CSSProperties } from "react";
import { Shop } from "./Shop";

/** Pictures for the three "How it works" steps. */
export function StepArt({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="art art-review" aria-hidden="true">
        <Shop kind="dental" />
        <div className="art-bubble">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>★</span>
          ))}
        </div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="art art-draft" aria-hidden="true">
        <div className="paper">
          <i style={{ width: "88%" }} />
          <i style={{ width: "72%" }} />
          <i className="bar" style={{ width: "46%" }} />
          <i style={{ width: "80%" }} />
          <i className="bar" style={{ width: "30%" }} />
          <span className="paper-scan" />
        </div>
        <svg className="shield" viewBox="0 0 48 54">
          <path d="M24 2 45 10v16c0 13-9 22-21 26C12 48 3 39 3 26V10z" fill="#5FD3B4" />
          <path className="draw" pathLength="1" d="m14 27 7 7 13-15" fill="none" stroke="#12302B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }
  return (
    <div className="art art-tap" aria-hidden="true">
      <div className="phone">
        <i style={{ width: "50%" }} />
        <i style={{ width: "90%" }} />
        <i style={{ width: "76%" }} />
        <b>Approve</b>
        <span className="ripple" />
      </div>
    </div>
  );
}
