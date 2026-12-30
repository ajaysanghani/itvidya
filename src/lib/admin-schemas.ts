import { z } from "zod";
import { APPLICATION_STATUSES, KNOWLEDGE_KINDS, PILLARS } from "@/data/lists";
import { isSlug } from "./slug";

/**
 * The rules for the forms of the administration, used in the browser and again on the server. Numbers
 * and dates stay text here, because that is what a form holds. The administration is in English only,
 * so messages are written out instead of named.
 */

const line = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);
const needed = (max: number) => line(max).min(1, "Fill this in.");
/** Texts keep their line breaks, and may be long. */
const long = (max: number) => z.string().max(max, `Use at most ${max.toLocaleString("en-IN")} characters.`);

/** Empty, or a whole number. */
const whole = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((value) => !value || (/^\d{1,9}$/.test(value) && Number(value) >= min && Number(value) <= max), `Use a whole number from ${min} to ${max.toLocaleString("en-IN")}.`);

const webAddress = line(500).refine((value) => !value || /^https?:\/\/[^\s.]+\.\S{2,}$/i.test(value), "Use a full address, such as https://example.com.");
const day = z
  .string()
  .trim()
  .refine((value) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))), "Choose a date.");
/** The last part of a page's address. Left empty, it is made from the name. */
const slug = line(80).refine((value) => !value || isSlug(value), "Use small letters, numbers and hyphens, such as know-yourself.");
/** Rows that were chosen from a list. */
const ids = z.array(z.string().max(60)).max(50);

const pillar = z.enum(PILLARS, "Choose a pillar.");

export const newProgrammeSchema = z.object({
  name: needed(120),
  kind: z.enum(["Programme", "Challenge"]),
  pillar,
});
export type NewProgrammeValues = z.infer<typeof newProgrammeSchema>;

export const programmeSchema = z.object({
  name: needed(120),
  slug,
  kind: z.enum(["Programme", "Challenge"]),
  pillar,
  domains: ids,
  price: whole(0, 100_000),
  summary: line(400),
  objectives: long(2000),
  audience: line(500),
  contributors: ids,
  reviewedBy: line(200),
  aiDraft: z.boolean(),
  featured: z.boolean(),
  order: whole(0, 999),
  introduction: long(20_000),
});
export type ProgrammeValues = z.infer<typeof programmeSchema>;

export const newDaySchema = z.object({ name: needed(120) });

const part = long(30_000);
export const daySchema = z.object({
  name: needed(120),
  minutes: whole(1, 600),
  objective: line(500),
  introduction: part,
  reading: part,
  media: part,
  example: part,
  reflect: part,
  practise: part,
  journal: part,
});
export type DayValues = z.infer<typeof daySchema>;

export const domainSchema = z.object({ name: needed(80), slug, pillar, summary: line(400), order: whole(0, 999) });
export type DomainValues = z.infer<typeof domainSchema>;

export const contributorSchema = z.object({
  name: needed(120),
  slug,
  work: line(200),
  about: long(4000),
  website: webAddress,
  order: whole(0, 999),
});
export type ContributorValues = z.infer<typeof contributorSchema>;

export const articleSchema = z.object({
  name: needed(160),
  slug,
  kind: z.enum(["Article", "Video", "Audio", "Download"]),
  pillar,
  domains: ids,
  knowledge: z.array(z.enum(KNOWLEDGE_KINDS)),
  summary: line(400),
  minutes: whole(1, 600),
  link: webAddress,
  contributors: ids,
  reviewedBy: line(200),
  aiDraft: z.boolean(),
  publishedOn: day,
  featured: z.boolean(),
  body: long(60_000),
});
export type ArticleValues = z.infer<typeof articleSchema>;

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9-]{3,30}$/, "Use 3 to 30 letters, numbers or hyphens."),
    kind: z.enum(["Percent", "Rupees"]),
    value: whole(1, 100_000).refine(Boolean, "Fill this in."),
    programme: z.string().max(60),
    active: z.boolean(),
    endsOn: day,
    limit: whole(1, 1_000_000),
  })
  .refine(({ kind, value }) => kind !== "Percent" || Number(value) <= 100, { path: ["value"], message: "A percentage goes up to 100." });
export type CouponValues = z.infer<typeof couponSchema>;

export const reviewSchema = z.object({ status: z.enum(APPLICATION_STATUSES), notes: long(5000) });
export type ReviewValues = z.infer<typeof reviewSchema>;

/** The files that can be added to a day, an article or a profile. */
export const UPLOAD_KINDS = {
  document: ["pdf", "docx", "pptx", "xlsx", "txt", "epub"],
  picture: ["jpg", "jpeg", "png", "webp", "gif", "avif"],
  sound: ["mp3", "m4a", "ogg", "wav"],
  film: ["mp4", "webm"],
} as const;
export type UploadKind = keyof typeof UPLOAD_KINDS;

/** Vercel accepts 4.5 MB in one request, and the form around the file needs a little of it. */
export const UPLOAD_LIMIT = 4 * 1024 * 1024;

export const extensionOf = (name: string) => /\.([a-z0-9]{2,5})$/i.exec(name)?.[1].toLowerCase() ?? "";

/** What is wrong with a file, or nothing. */
export function fileProblem(file: { name: string; size: number }, kinds: readonly UploadKind[]): string | undefined {
  const allowed = kinds.flatMap((kind) => UPLOAD_KINDS[kind] as readonly string[]);
  if (!allowed.includes(extensionOf(file.name))) return `Choose one of these kinds of file: ${allowed.join(", ")}.`;
  if (file.size > UPLOAD_LIMIT) return "This file is larger than 4 MB. Add larger files in Notion, or link to them.";
  if (!file.size) return "This file is empty.";
  return undefined;
}
