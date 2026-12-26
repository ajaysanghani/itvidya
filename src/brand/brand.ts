import { mix } from "./derive";

/**
 * The IT Vidya brand kit. Change the brand here and nowhere else: the pages, menu, footer, favicon,
 * browser bar and share images all read this file. Steps are in README.md, next to it.
 */

/** The one brand colour. Every other colour on the site is worked out from it. */
const deep = "#0f4250";

/** Light pages and dark text. To set either by hand, replace the mix with a colour such as "#f2f6f5". */
const surface = mix(deep, "#ffffff", 0.054);
const ink = mix(deep, "#000000", 0.515);

/** Text on the dark levels, and the clear page at Wisdom. */
const clear = "#ffffff";

export const brand = {
  name: "IT Vidya",
  tagline: "Inner Transformation",

  colors: { deep, surface, ink, clear },

  /** The page gets deeper from Taste (1) to Agency (4), then opens into clear white at Wisdom (5). */
  levels: [
    { background: mix(deep, surface, 0.16), text: ink },
    { background: mix(deep, surface, 0.36), text: ink },
    { background: mix(deep, surface, 0.92), text: clear },
    { background: mix(deep, "#000000", 0.62), text: clear },
    { background: clear, text: deep },
  ],

  fonts: {
    /** One family for Hindi and English. It is loaded in fonts.css. */
    text: '"Tiro Devanagari Hindi", Georgia, "Kohinoor Devanagari", "Nirmala UI", serif',
    /** Share images are drawn separately and need a .woff or .ttf file. They cannot read .woff2. */
    shareImage: "node_modules/@fontsource/tiro-devanagari-hindi/files/tiro-devanagari-hindi-latin-400-normal.woff",
  },

  /** Corner radius of buttons and form fields. */
  radius: "3px",

  motion: {
    /** Seconds the dot takes to go round each ring, from the outer ring inward. */
    turnSeconds: [24, 36, 54, 80],
    /** Milliseconds the dot takes to move in by one ring. */
    stepMs: 600,
  },

  /**
   * Logo files, kept in public/brand/. Example: "/brand/logo.svg".
   * While these are null, the site shows the name as text and a dot inside a circle as the favicon.
   */
  logo: {
    onLight: null as string | null,
    onDark: null as string | null,
    favicon: null as string | null,
  },
};

export type Level = 0 | 1 | 2 | 3 | 4 | 5;

/** Background, text and quieter text of a level. Level 0 is the light page of the first screen, Source and Contact. */
export function levelColors(level: Level) {
  const { background, text } = level === 0 ? { background: surface, text: ink } : brand.levels[level - 1];
  return { background, text, softText: mix(text, background, 0.78), line: mix(text, background, 0.28) };
}
