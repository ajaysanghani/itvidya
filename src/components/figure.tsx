import type { Level } from "@/brand/brand";

/** Radius of each ring as a share of the figure's width, from the outer ring inward. globals.css places the dot to match. */
export const RING_RADII = [0.475, 0.365, 0.255, 0.145];

/**
 * Four rings around one centre: the outer ring is Taste, the centre is Wisdom. A dot goes round the
 * ring of the current level, and is still at the centre. The current level comes from `ring`, or from
 * data-ring on an element around the figure (the home page changes it while scrolling).
 */
export function Figure({ ring }: { ring?: Level }) {
  return (
    <div className="figure" data-ring={ring} aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        {RING_RADII.map((radius, i) => (
          <circle key={radius} className="ring" data-level-ring={i + 1} cx="50" cy="50" r={radius * 100} />
        ))}
        <circle className="centre" cx="50" cy="50" r="2.2" />
      </svg>
      <div className="orbit">
        <span className="dot" />
      </div>
    </div>
  );
}
