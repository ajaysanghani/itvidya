/**
 * The languages of the platform. English is open. To open another one: translate src/i18n/en.ts into
 * a new file, add it to `texts` in src/i18n/index.ts, add its long pages in content/pages/, and set
 * `open` to true here. Programmes and articles are translated as rows in Notion, with the same slug
 * and their own Language.
 */
export const languages = {
  en: { name: "English", own: "English", row: "English", locale: "en_IN", open: true },
  hi: { name: "Hindi", own: "हिन्दी", row: "Hindi", locale: "hi_IN", open: false },
  gu: { name: "Gujarati", own: "ગુજરાતી", row: "Gujarati", locale: "gu_IN", open: false },
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = "en";
export const openLanguages = (Object.keys(languages) as Lang[]).filter((lang) => languages[lang].open);

export const isLang = (value: unknown): value is Lang => typeof value === "string" && value in languages;

/** English addresses have no prefix: /explore. Other languages do: /hi/explore. */
export function localPath(lang: Lang, path: string): string {
  if (lang === defaultLang || !path.startsWith("/")) return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}
