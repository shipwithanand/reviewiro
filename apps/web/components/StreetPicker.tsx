"use client";

import { useState } from "react";
import { shops } from "@/lib/samples";
import { Shop } from "./Shop";

const packs = {
  strict: {
    title: "Strict rules",
    rules: [
      "Never confirms someone is a patient or client",
      "Keeps out treatments, visits, cases, bills and insurance",
      "Moves hard conversations to a private call",
    ],
    also: "Medical and accounting use strict rules too.",
  },
  friendly: {
    title: "Friendly rules",
    rules: [
      "No discounts or offers in exchange for reviews",
      "No links or other phone numbers",
      "Never argues with a customer",
    ],
    also: "Home services and most other shops use friendly rules too.",
  },
};

export function StreetPicker() {
  const [picked, setPicked] = useState(shops[0]!);
  const pack = packs[picked.pack];

  return (
    <div className="picker">
      <div className="picker-street" role="group" aria-label="Pick a business type">
        {shops.map((shop) => (
          <button
            key={shop.kind}
            type="button"
            className="picker-shop"
            aria-pressed={shop.kind === picked.kind}
            onClick={() => setPicked(shop)}
          >
            <Shop kind={shop.kind} />
            <span>{shop.label}</span>
          </button>
        ))}
      </div>

      <div className="picker-panel" aria-live="polite">
        <div>
          <h3>{pack.title}</h3>
          <ul className="rule-list">
            {pack.rules.map((rule) => (
              <li key={rule}>
                <span className="check">✓</span> {rule}
              </li>
            ))}
          </ul>
          <p className="picker-also">{pack.also}</p>
        </div>
        <div className="chat" key={picked.kind}>
          <p className="bubble bubble-in">“{picked.review}”</p>
          <p className="bubble bubble-out">{picked.reply}</p>
          <p className="chat-note">Kept out: {picked.leftOut}</p>
        </div>
      </div>
    </div>
  );
}
