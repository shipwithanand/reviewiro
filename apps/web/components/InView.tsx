"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Plays the CSS animations inside it once, when it scrolls into view.
 * Without JavaScript or with reduced motion, data-view is never set and
 * everything simply shows in its finished state.
 */
export function InView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"out" | "in">();

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen: leave it alone so nothing flashes.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) return;

    setView("out");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setView("in");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} data-view={view}>
      {children}
    </div>
  );
}
