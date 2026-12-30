import localFont from "next/font/local";
import { brand } from "./brand";

/**
 * The Latin letters of both families, loaded early so that text does not jump. Other scripts, and
 * signs such as the rupee, come from fonts.css, and only when a page uses them.
 */
const headingLatin = localFont({
  src: "../../node_modules/@fontsource-variable/eczar/files/eczar-latin-wght-normal.woff2",
  weight: "400 800",
  adjustFontFallback: "Times New Roman",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+20-7E, U+A0-FF, U+131, U+152-153, U+2C6, U+2DA, U+2DC, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2039-203A, U+2044, U+20AC, U+2122, U+2212, U+2215",
    },
  ],
});

const textLatin = localFont({
  src: [
    { path: "../../node_modules/@fontsource/mukta/files/mukta-latin-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/mukta/files/mukta-latin-600-normal.woff2", weight: "600" },
  ],
  adjustFontFallback: "Arial",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+20-7E, U+A0-FF, U+131, U+152-153, U+2C6, U+2DA, U+2DC, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2039-203A, U+2044, U+20AC, U+2122, U+2212, U+2215",
    },
  ],
});

/** The early file first, then the brand's own list, and the measured stand-in just before the system fonts. */
function stack(font: { style: { fontFamily: string } }, list: string): string {
  const [first, ...standIns] = font.style.fontFamily.split(/,\s*/);
  const [family, ...rest] = list.split(/,\s*/);
  return [first, family, ...standIns, ...rest].join(", ");
}

export const fontVariables = {
  "--brand-font-heading": stack(headingLatin, brand.fonts.heading),
  "--brand-font-text": stack(textLatin, brand.fonts.text),
};
