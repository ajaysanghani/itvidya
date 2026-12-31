import { mix } from "./derive";

/**
 * The ITVidya brand kit. Change the brand here and nowhere else: pages, buttons, programme covers,
 * favicon, browser bar and share images all read this file. The steps are in README.md, next to it.
 */

/** The lead colour. The logo has its own: a cyan flower. */
const indigo = "#42309a";
const ink = "#2a2436";

/** Undyed cotton: the page itself, and quiet panels on it. */
const cotton = "#fbf8f3";
const cottonDeep = "#f1ebdf";

/** Two natural dyes that support the indigo: turmeric and madder. */
const saffron = "#dfa23f";
const terracotta = "#a94e35";

export const brand = {
  name: "ITVidya",
  /** The line under the logo. */
  tagline: "inner technology",
  positioning: "Inner Technology for Human Transformation",

  colors: {
    indigo,
    indigoDeep: "#261a63",
    /** Hover and pressed states of indigo buttons. */
    indigoStrong: mix("#000000", indigo, 0.22),
    /** A light wash of indigo: selected items, quiet notices. */
    indigoWash: mix(indigo, cotton, 0.1),
    ink,
    inkSoft: mix(ink, cotton, 0.76),
    /** Hairlines, and the stronger outline that form fields need. */
    line: mix(ink, cotton, 0.16),
    lineStrong: mix(ink, cotton, 0.58),
    cotton,
    cottonDeep,
    paper: "#ffffff",
    saffron,
    terracotta,
    /** Messages: something went well, something needs fixing. */
    leaf: "#2c6549",
    leafWash: mix("#2c6549", cotton, 0.12),
    madder: "#9b2c2c",
    madderWash: mix("#9b2c2c", cotton, 0.1),
    /**
     * Lines in the charts of the administration. The first is a lighter indigo, because the brand's
     * own is too dark next to the second for people who see colours differently.
     */
    chartOne: "#5a45c4",
    chartTwo: terracotta,
  },

  /**
   * The cloths. Each pillar of learning has its own dye. A programme's cover is a cloth with one
   * knot for each day, and the knots fill in as the learner completes days.
   */
  cloths: {
    indigo: { ground: indigo, text: cotton, soft: mix(cotton, indigo, 0.82), knot: "#efe8ff", spot: saffron },
    saffron: { ground: saffron, text: "#2a1c40", soft: mix("#2a1c40", saffron, 0.9), knot: "#33226f", spot: "#8e3420" },
    terracotta: { ground: terracotta, text: "#fff9ef", soft: mix("#fff9ef", terracotta, 0.92), knot: "#ffeedd", spot: "#f2c062" },
    night: { ground: "#261a63", text: cotton, soft: mix(cotton, "#261a63", 0.78), knot: "#c9c0ff", spot: saffron },
  },

  fonts: {
    /** Headings. One family for English and Hindi, drawn in India. */
    heading: '"Eczar Variable", "Rasa Variable", "Noto Serif Gujarati", Georgia, serif',
    /** Everything else, in English and Hindi. "Mukta Vaani" is its Gujarati companion, for later. */
    text: 'Mukta, "Mukta Vaani", "Nirmala UI", "Noto Sans Gujarati", system-ui, sans-serif',
    /** Share images are drawn separately and need .woff or .ttf files. They cannot read .woff2. */
    shareHeading: "node_modules/@fontsource/eczar/files/eczar-latin-500-normal.woff",
    shareText: "node_modules/@fontsource/eczar/files/eczar-latin-400-normal.woff",
  },

  /** Corner radius of buttons, fields and panels. */
  radius: "0.375rem",

  /** Logo files, kept in public/brand/. Width and height are the shape of the drawing. */
  logo: {
    onLight: { src: "/brand/itvidya-light.svg", width: 291, height: 100 },
    onDark: { src: "/brand/itvidya-dark.svg", width: 291, height: 100 },
    withTaglineOnLight: { src: "/brand/itvidya-tagline-light.svg", width: 291, height: 100 },
    withTaglineOnDark: { src: "/brand/itvidya-tagline-dark.svg", width: 291, height: 100 },
    /** The flower on a solid tile, for the favicon. Only the outer petals: the inner ones blur when small. */
    symbol: { src: "/brand/symbol.svg", width: 64, height: 64 },
    /** The whole flower on a tile, for a phone's home screen. */
    symbolPhone: { src: "/brand/symbol-phone.svg", width: 64, height: 64 },
  },
};

export type Cloth = keyof typeof brand.cloths;
