"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Whether someone has just arrived, and not reloaded or come from another page of the site. */
function hasArrived(): boolean {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (entry && entry.type !== "navigate") return false;
  try {
    return !document.referrer || new URL(document.referrer).host !== window.location.host;
  } catch {
    return true;
  }
}

/** Tells the server that a page was opened. No cookie, no name, no number for the visitor. */
export function CountVisits() {
  const pathname = usePathname();
  const last = useRef<string>(undefined);
  useEffect(() => {
    if (last.current === pathname) return;
    const visit = last.current === undefined && hasArrived();
    last.current = pathname;
    const asked = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (navigator.doNotTrack === "1" || asked.globalPrivacyControl) return;
    navigator.sendBeacon("/api/visit", JSON.stringify({ path: pathname, visit }));
  }, [pathname]);
  return null;
}
