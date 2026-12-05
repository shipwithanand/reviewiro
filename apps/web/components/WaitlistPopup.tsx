"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { WaitlistForm } from "@/components/WaitlistForm";
import {
  POPUP_DELAY_MS,
  POPUP_STORAGE_KEY,
  readPopupMemory,
  shouldShowPopup,
  type PopupMemory,
} from "@/lib/waitlist/popup";

function remember(memory: PopupMemory) {
  try {
    localStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Private mode or storage blocked: the card just may show again later.
  }
}

/**
 * A small "Get early access" card that slides up in the corner after a visitor
 * has spent a few seconds on the marketing site. Not a full-screen popup:
 * the page stays usable, and one tap closes it.
 */
export function WaitlistPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    let memory: PopupMemory = {};
    try {
      memory = readPopupMemory(localStorage.getItem(POPUP_STORAGE_KEY));
    } catch {
      return;
    }
    if (!shouldShowPopup(pathname, memory, Date.now())) {
      setOpen(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setOpen(true);
      track("early_access_card_shown", { page: pathname });
    }, POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const close = useCallback(() => {
    setOpen(false);
    track("early_access_card_closed", { page: pathname, joined });
    if (!joined) remember({ closedAt: Date.now() });
  }, [joined, pathname]);

  const onJoined = useCallback(() => {
    setJoined(true);
    track("early_access_card_joined", { page: pathname });
    remember({ joined: true });
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  return (
    <aside className="ea-card" role="dialog" aria-labelledby="ea-card-title" aria-modal="false">
      <button type="button" className="ea-close" onClick={close} aria-label="Close">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
        </svg>
      </button>
      {!joined && (
        <>
          <p className="ea-eyebrow">Early access</p>
          <h2 id="ea-card-title" className="ea-title">
            Want safe review replies for your business?
          </h2>
          <p className="ea-text">Join the waitlist. We’ll email you when your spot opens.</p>
        </>
      )}
      <WaitlistForm source="popup" compact onJoined={onJoined} />
    </aside>
  );
}
