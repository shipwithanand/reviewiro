"use client";

import { type ReactNode, useEffect, useState } from "react";
import { Checking } from "./Checking";
import { MIN_CHECK_MS, checkStart } from "./timing";

/** Keeps the checking steps up until MIN_CHECK_MS has passed, then shows the results. */
export function Reveal({ phrase, children }: { phrase: string; children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wait = Math.max(0, MIN_CHECK_MS - (Date.now() - checkStart()));
    const timer = setTimeout(() => {
      setReady(true);
      window.scrollTo({ top: 0 });
    }, wait);
    return () => clearTimeout(timer);
  }, []);

  return ready ? <>{children}</> : <Checking phrase={phrase} />;
}
