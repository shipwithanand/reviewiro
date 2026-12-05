"use client";

import { useState } from "react";

/** The risky reply. Its private words get covered as it scrolls in; the button uncovers them. */
export function CoveredReply() {
  const [covered, setCovered] = useState(true);
  return (
    <div className="covered" data-covered={covered}>
      <p className="quote">
        “Thanks Sarah! So glad your <mark className="cover">crown replacement</mark> went well. See you at your{" "}
        <mark className="cover">six-month cleaning</mark>, and don’t worry, your{" "}
        <mark className="cover">insurance</mark> should cover the rest.”
      </p>
      <p className="why">Confirms she’s a patient, names her treatment and mentions her insurance.</p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCovered(!covered)}>
        {covered ? "Show the private details" : "Cover the private details"}
      </button>
    </div>
  );
}
