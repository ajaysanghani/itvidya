"use client";

import { useEffect, useRef } from "react";

/**
 * Wraps the home page's screens and moves the dot in by one ring as each level fills the screen.
 * Each screen carries data-step (0 for the first screen, then 1 to 5). The one-ring move and the
 * brighter ring are CSS transitions that follow data-ring; only the dot's speed is set here.
 */
export function Descent({ turnSeconds, children }: { turnSeconds: number[]; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const go = (step: number) => {
      root.dataset.ring = String(step);
      // The dot slows on each inner ring and stops at the centre. Changing the playback rate, rather
      // than the duration, keeps it from jumping.
      const seconds = turnSeconds[Math.max(step, 1) - 1];
      root.querySelectorAll(".orbit").forEach((orbit) => {
        orbit.getAnimations().forEach((a) => a.updatePlaybackRate(seconds ? turnSeconds[0] / seconds : 0));
      });
    };
    // The screen that crosses the middle of the window is the current one.
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((e) => e.isIntersecting);
        if (current) go(Number((current.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    root.querySelectorAll("[data-step]").forEach((screen) => observer.observe(screen));
    return () => observer.disconnect();
  }, [turnSeconds]);

  return (
    <div ref={ref} data-ring="0">
      {children}
    </div>
  );
}
