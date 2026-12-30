import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/data";
import { openLanguages } from "@/i18n/config";
import { LESSON_PARTS, splitLesson } from "@/lib/lesson";
import { listMedia, parseBlocks } from "@/lib/markdown";
import { CONTENT_TAG, getCatalogue } from "./catalogue";
import { findEnrolment, isOpen } from "./enrolments";
import { currentAdmin, currentMember } from "./session";

/**
 * Files and pictures that are kept in Notion. Their addresses there stop working after an hour, so
 * pages point to /api/media/… instead, which checks who is asking and then finds the address of now.
 */
export const MEDIA_TABLES = ["programmes", "modules", "articles", "contributors"] as const;
export type MediaTable = (typeof MEDIA_TABLES)[number];

/** Who may open the files of a page. Day 1 of a programme that is on offer is free to read, like its text. */
export async function mayOpen(table: MediaTable, id: string): Promise<"everyone" | "this person" | "nobody"> {
  for (const lang of openLanguages) {
    const catalogue = await getCatalogue(lang);
    if (table !== "modules") {
      if (catalogue[table].some((item) => item.id === id)) return "everyone";
      continue;
    }
    const programme = catalogue.programmes.find((item) => item.days.some((day) => day.id === id));
    if (!programme) continue;
    if (programme.open && programme.days[0].id === id) return "everyone";
    const member = await currentMember();
    if (member && isOpen(await findEnrolment(member.id, programme.slug))) return "this person";
    break;
  }
  return (await currentAdmin()) ? "this person" : "nobody";
}

/** The address of one file at this moment. It is remembered for much less than the hour it is valid. */
export async function findFile(table: MediaTable, id: string, part: string, index: number): Promise<string | null> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 900, expire: 1800 });
  cacheTag(CONTENT_TAG);

  const store = await db();
  if (part === "text" && table !== "contributors") {
    const body = await store[table].readBody(id);
    // The parts of a day are drawn one after another, whatever their order in Notion, and counted in that order.
    const lesson = table === "modules" ? splitLesson(body) : undefined;
    const media = lesson ? LESSON_PARTS.flatMap((name) => listMedia(parseBlocks(lesson[name]))) : listMedia(parseBlocks(body));
    return media[index] ?? null;
  }
  if (part === "materials" && table === "modules") return (await store.modules.get(id))?.materials[index]?.url ?? null;
  if (part === "file" && table === "articles") return (await store.articles.get(id))?.file[index]?.url ?? null;
  if (part === "photo" && table === "contributors") return (await store.contributors.get(id))?.photo[index]?.url ?? null;
  return null;
}
