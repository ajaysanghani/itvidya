"use client";

import { brand } from "@/brand/brand";

/** The last resort, for when even the frame of the page fails. It must not depend on anything else. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const { cotton, ink, indigo } = brand.colors;
  return (
    <html lang="en">
      <body style={{ margin: 0, background: cotton, color: ink, fontFamily: "system-ui, sans-serif", lineHeight: 1.6 }}>
        <main style={{ maxWidth: "34rem", padding: "18vh 1.5rem" }}>
          <title>{`Something went wrong | ${brand.name}`}</title>
          <h1 style={{ fontFamily: "Georgia, serif", fontSize: "2rem", lineHeight: 1.2 }}>This page could not be shown</h1>
          <p>Nothing you saved is lost. Please try again. If it keeps happening, come back in a few minutes.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: 48, padding: "0 1.25rem", border: 0, borderRadius: brand.radius, background: indigo, color: cotton, font: "inherit", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
