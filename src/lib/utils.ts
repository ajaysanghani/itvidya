import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Our own names for text sizes, so that `text-note text-indigo` is not mistaken for two colours. */
const merge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["small", "note", "body", "lead", "title-s", "title-m", "title-l", "title-xl"] }] } },
});

/** Joins class names. Where two set the same thing, the later one wins. */
export const cn = (...names: ClassValue[]) => merge(clsx(names));
