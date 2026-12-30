import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { db } from "@/data";
import { PILLARS, type Article, type Contributor, type Domain, type KnowledgeKind, type Module, type Pillar, type Programme } from "@/data/schema";
import { defaultLang, languages, type Lang } from "@/i18n/config";

/**
 * Everything that is published, read in one go and then kept. Notion allows about three requests a
 * second, so pages never ask it directly. What is saved in the administration shows at once. A change
 * made in Notion itself shows within about ten minutes, or at once after "Refresh from Notion".
 */
export const CONTENT_TAG = "content";
export const CONTENT_LIFE = { stale: 300, revalidate: 600, expire: 7 * 24 * 3600 };

export interface DomainInfo {
  id: string;
  slug: string;
  name: string;
  summary: string;
  pillar: Pillar;
}

export interface PersonInfo {
  id: string;
  slug: string;
  name: string;
  work: string;
  about: string;
  website: string;
  hasPhoto: boolean;
}

export interface DayInfo {
  id: string;
  slug: string;
  name: string;
  /** Its place among the published days: 1, 2, 3 and so on. */
  day: number;
  minutes: number;
  objective: string;
  /** Names of the files that come with the day. */
  materials: string[];
}

export interface ProgrammeInfo {
  id: string;
  slug: string;
  name: string;
  kind: "Programme" | "Challenge";
  /** False once it is archived: no longer offered, but still there for people who are enrolled. */
  open: boolean;
  pillar: Pillar;
  /** Slugs. */
  domains: string[];
  price: number;
  summary: string;
  objectives: string[];
  audience: string;
  /** Slugs. */
  contributors: string[];
  /** The outside expert who has checked it, if anyone has. */
  reviewedBy: string;
  aiDraft: boolean;
  featured: boolean;
  days: DayInfo[];
  /** The average length of a day. */
  minutes: number;
}

export interface ArticleInfo {
  id: string;
  slug: string;
  name: string;
  kind: "Article" | "Video" | "Audio" | "Download";
  pillar: Pillar;
  /** Slugs. */
  domains: string[];
  knowledge: KnowledgeKind[];
  summary: string;
  minutes: number;
  link: string;
  /** Names of the files that were added to it. */
  files: string[];
  /** Slugs. */
  contributors: string[];
  reviewedBy: string;
  aiDraft: boolean;
  publishedOn: string | null;
  updatedOn: string;
  featured: boolean;
}

export interface Catalogue {
  domains: DomainInfo[];
  contributors: PersonInfo[];
  programmes: ProgrammeInfo[];
  articles: ArticleInfo[];
}

const byOrder = (a: { order: number | null; name: string }, b: { order: number | null; name: string }) =>
  (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name);

const pillarOf = (value: string | null): Pillar => PILLARS.find((pillar) => pillar === value) ?? PILLARS[0];

export const splitLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);

/**
 * Rows in the language asked for, and English ones that have no translation yet. A row without a
 * language counts as English.
 */
function inLanguage<Item extends { slug: string; language: string | null }>(rows: Item[], lang: Lang): Item[] {
  const own = rows.filter((row) => row.slug && (row.language || languages[defaultLang].row) === languages[lang].row);
  if (lang === defaultLang) return own;
  const translated = new Set(own.map((row) => row.slug));
  return [...own, ...inLanguage(rows, defaultLang).filter((row) => !translated.has(row.slug))];
}

/** The days of one programme, in order. */
export function toDays(modules: Module[], programmeId: string): DayInfo[] {
  return modules
    .filter((module) => module.programme.includes(programmeId))
    .sort((a, b) => (a.day ?? 999) - (b.day ?? 999) || a.createdAt.localeCompare(b.createdAt))
    .map((module, i) => ({
      id: module.id,
      slug: module.slug || module.id,
      name: module.name,
      day: i + 1,
      minutes: module.minutes ?? 0,
      objective: module.objective,
      materials: module.materials.map((file) => file.name),
    }));
}

export function toProgramme(row: Programme, days: DayInfo[], slugs: Map<string, string>): ProgrammeInfo {
  const slugsOf = (ids: string[]) => ids.flatMap((id) => slugs.get(id) ?? []);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    kind: row.kind === "Challenge" ? "Challenge" : "Programme",
    open: row.status === "Published",
    pillar: pillarOf(row.pillar),
    domains: slugsOf(row.domains),
    price: Math.max(0, row.price ?? 0),
    summary: row.summary,
    objectives: splitLines(row.objectives),
    audience: row.audience,
    contributors: slugsOf(row.contributors),
    reviewedBy: row.reviewedBy,
    aiDraft: row.aiDraft,
    featured: row.featured,
    days,
    minutes: days.length ? Math.round(days.reduce((sum, day) => sum + day.minutes, 0) / days.length) : 0,
  };
}

export function toArticle(row: Article, slugs: Map<string, string>): ArticleInfo {
  const slugsOf = (ids: string[]) => ids.flatMap((id) => slugs.get(id) ?? []);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    kind: row.kind ?? "Article",
    pillar: pillarOf(row.pillar),
    domains: slugsOf(row.domains),
    knowledge: row.knowledge as KnowledgeKind[],
    summary: row.summary,
    minutes: row.minutes ?? 0,
    link: row.link ?? "",
    files: row.file.map((file) => file.name),
    contributors: slugsOf(row.contributors),
    reviewedBy: row.reviewedBy,
    aiDraft: row.aiDraft,
    publishedOn: row.publishedOn,
    updatedOn: row.updatedAt,
    featured: row.featured,
  };
}

const toDomain = (row: Domain): DomainInfo => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  summary: row.summary,
  pillar: pillarOf(row.pillar),
});

const toPerson = (row: Contributor): PersonInfo => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  work: row.work,
  about: row.about,
  website: row.website ?? "",
  hasPhoto: row.photo.length > 0,
});

/** Asked for once in each page that is drawn, however many parts of the page need it. */
export const getCatalogue = cache((lang: Lang): Promise<Catalogue> => readCatalogue(lang));

async function readCatalogue(lang: Lang): Promise<Catalogue> {
  "use cache: remote";
  cacheLife(CONTENT_LIFE);
  cacheTag(CONTENT_TAG);

  const store = await db();
  const published = { status: "Published" } as const;
  const [domainRows, personRows, programmeRows, moduleRows, articleRows] = await Promise.all([
    store.domains.find({ where: published }),
    store.contributors.find({ where: published }),
    store.programmes.find({ where: { status: { in: ["Published", "Archived"] } } }),
    store.modules.find({ where: published }),
    store.articles.find({ where: published }),
  ]);

  const domains = inLanguage(domainRows, lang).sort(byOrder);
  const contributors = inLanguage(personRows, lang).sort(byOrder);
  // Every language's rows are listed here, so that a translated programme may point to an English domain.
  const slugs = new Map([...domainRows, ...personRows].map((row) => [row.id, row.slug]));

  return {
    domains: domains.map(toDomain),
    contributors: contributors.map(toPerson),
    programmes: inLanguage(programmeRows, lang)
      .sort(byOrder)
      .map((row) => toProgramme(row, toDays(moduleRows, row.id), slugs))
      .filter((programme) => programme.days.length > 0),
    articles: inLanguage(articleRows, lang)
      .sort((a, b) => (b.publishedOn ?? "").localeCompare(a.publishedOn ?? "") || a.createdAt.localeCompare(b.createdAt))
      .map((row) => toArticle(row, slugs)),
  };
}

export async function findProgramme(lang: Lang, slug: string): Promise<ProgrammeInfo | undefined> {
  return (await getCatalogue(lang)).programmes.find((programme) => programme.slug === slug);
}

/** What is offered now, without archived programmes. */
export async function getOpenProgrammes(lang: Lang): Promise<ProgrammeInfo[]> {
  return (await getCatalogue(lang)).programmes.filter((programme) => programme.open);
}

/** The text of a page in Notion, as Markdown. Callers check first whether the reader may see it. */
export async function getBody(table: "programmes" | "modules" | "articles", id: string): Promise<string> {
  "use cache: remote";
  cacheLife(CONTENT_LIFE);
  cacheTag(CONTENT_TAG);
  const store = await db();
  return store[table].readBody(id);
}
