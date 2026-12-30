import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { contentFolder } from "@/data/launch";
import { defaultLang, type Lang } from "@/i18n/config";
import { asText, parseFrontMatter } from "@/lib/front-matter";

export type LongPage = "about" | "editorial-guidelines" | "privacy" | "terms" | "refunds";

/** A long page from content/pages/. English stands in until there is a translation. */
export async function getLongPage(lang: Lang, page: LongPage) {
  "use cache";
  cacheLife("max");
  const open = (language: Lang) => fs.readFile(path.join(contentFolder(), "pages", language, `${page}.md`), "utf8");
  const source = await open(lang).catch(() => open(defaultLang));
  const { data, body } = parseFrontMatter(source);
  return { title: asText(data.title), description: asText(data.description), draft: data.draft === "yes", body };
}
