"use client";

import { createContext, use, type ReactNode } from "react";
import { defaultLang, localPath, type Lang } from "./config";
import { interactive, type InteractiveText } from "./en/interactive";

const texts: Record<Lang, InteractiveText> = { en: interactive, hi: interactive, gu: interactive };

const LangContext = createContext<Lang>(defaultLang);

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** The words for buttons, forms and menus, in the language of the page. */
export const useText = (): InteractiveText => texts[use(LangContext)];

export function useLang() {
  const lang = use(LangContext);
  return { lang, path: (path: string) => localPath(lang, path) };
}
