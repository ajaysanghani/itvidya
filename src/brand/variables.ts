import type { CSSProperties } from "react";
import { brand, type Cloth } from "./brand";
import { fontVariables } from "./fonts";

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** The brand as CSS variables. The root layouts put them on <html>, and globals.css uses them. */
export const brandVariables = {
  ...Object.fromEntries(Object.entries(brand.colors).map(([name, value]) => [`--brand-${kebab(name)}`, value])),
  ...fontVariables,
  "--brand-radius": brand.radius,
} as CSSProperties;

/** The colours of each cloth, as rules for globals.css: [data-cloth="indigo"] { … } */
export const clothRules = (Object.keys(brand.cloths) as Cloth[])
  .map((cloth) => {
    const { ground, text, soft, knot, spot } = brand.cloths[cloth];
    return `[data-cloth="${cloth}"]{--cloth-ground:${ground};--cloth-text:${text};--cloth-soft:${soft};--cloth-knot:${knot};--cloth-spot:${spot}}`;
  })
  .join("");
