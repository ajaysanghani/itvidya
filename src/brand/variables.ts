import type { CSSProperties } from "react";
import { brand, levelColors, type Level } from "./brand";

const levels: Level[] = [0, 1, 2, 3, 4, 5];

/** The brand as CSS variables. The root layout puts them on <html>, and globals.css uses them. */
export const brandVariables = {
  "--brand-deep": brand.colors.deep,
  ...Object.fromEntries(
    levels.flatMap((level) => {
      const { background, text, softText, line } = levelColors(level);
      const name = level === 0 ? "surface" : `level${level}`;
      return [
        [`--brand-${name}`, background],
        [`--brand-on-${name}`, text],
        [`--brand-soft-on-${name}`, softText],
        [`--brand-line-on-${name}`, line],
      ];
    }),
  ),
  "--brand-font": brand.fonts.text,
  "--brand-radius": brand.radius,
  "--brand-step": `${brand.motion.stepMs}ms`,
  ...Object.fromEntries(brand.motion.turnSeconds.map((seconds, i) => [`--brand-turn${i + 1}`, `${seconds}s`])),
} as CSSProperties;
