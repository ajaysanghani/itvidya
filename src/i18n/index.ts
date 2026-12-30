import { lang as rootLang } from "next/root-params";
import { defaultLang, isLang, languages, type Lang } from "./config";
import { en, type Text } from "./en";

/** Languages that are not translated yet fall back to English. */
const texts: Record<Lang, Text> = { en, hi: en, gu: en };

export const textIn = (lang: Lang): Text => texts[lang];

/** The language of the page being drawn. For Server Components. */
export async function currentLang(): Promise<Lang> {
  const value = await rootLang();
  return isLang(value) && languages[value].open ? value : defaultLang;
}

export async function getText(): Promise<Text> {
  return textIn(await currentLang());
}
