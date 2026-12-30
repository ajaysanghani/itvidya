import "server-only";
import { db, notion } from "@/data";
import type { StoredFile } from "@/data/fields";
import { uploadFile } from "@/data/notion/upload";
import type { Article, Contributor, Domain, Module, Programme } from "@/data/schema";
import { defaultLang, languages } from "@/i18n/config";
import {
  fileProblem,
  type ArticleValues,
  type ContributorValues,
  type DayValues,
  type DomainValues,
  type NewProgrammeValues,
  type ProgrammeValues,
  type UploadKind,
} from "@/lib/admin-schemas";
import { dayInIndia } from "@/lib/format";
import { joinLesson, LESSON_PARTS, splitLesson, type Lesson } from "@/lib/lesson";
import { isTemporary, listMedia, parseBlocks } from "@/lib/markdown";
import { slugify } from "@/lib/slug";
import { oneAtATime } from "../one-at-a-time";

/**
 * Creating, changing, ordering and publishing content. Nothing here asks who is calling: the actions
 * in ../actions/admin.ts do that before they call anything.
 */

/** Something the administrator has to change first. Named by the field it is about, or "form". */
export type Problems = Record<string, string>;
export type Saved = { id: string; problems?: undefined } | { id?: undefined; problems: Problems };

const problem = (field: string, message: string): Saved => ({ problems: { [field]: message } });
const gone = problem("form", "This is no longer there. Someone may have deleted it.");

const numberOf = (value: string): number | null => (value === "" ? null : Number(value));
const LANGUAGE = languages[defaultLang].row;

type Named = "programmes" | "domains" | "articles" | "contributors";
type Status = "Draft" | "Published" | "Archived";

/**
 * The last part of the page's address. It can be chosen while something is a draft. After that it
 * stays, because links, saved articles and learners' progress depend on it.
 */
async function slugFor(table: Named, row: { id: string; slug: string; status: string | null } | null, wanted: string, name: string): Promise<{ slug: string } | { taken: string }> {
  if (row?.slug && row.status !== "Draft") return { slug: row.slug };
  const rows = await (await db())[table].find();
  const others = new Map(rows.filter((other) => other.id !== row?.id && (other.language ?? LANGUAGE) === LANGUAGE).map((other) => [other.slug, other.name]));
  if (wanted) return others.has(wanted) ? { taken: `“${others.get(wanted)}” already has this address.` } : { slug: wanted };
  const base = slugify(name) || `${table.replace(/s$/, "")}-${Date.now().toString(36)}`;
  let slug = base;
  for (let i = 2; others.has(slug); i++) slug = `${base}-${i}`;
  return { slug };
}

/** Only rows that exist, in case someone deleted one while the form was open. */
async function known(table: "domains" | "contributors", ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const rows = new Set((await (await db())[table].find()).map((row) => row.id));
  return ids.filter((id) => rows.has(id));
}

/* Programmes */

export interface ProgrammeSummary {
  row: Programme;
  days: number;
  publishedDays: number;
}

const byOrder = (a: { order: number | null; name: string }, b: { order: number | null; name: string }) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name);

export async function listProgrammes(): Promise<ProgrammeSummary[]> {
  const store = await db();
  const [rows, modules] = await Promise.all([store.programmes.find(), store.modules.find()]);
  return rows.sort(byOrder).map((row) => {
    const days = modules.filter((module) => module.programme.includes(row.id));
    return { row, days: days.length, publishedDays: days.filter((day) => day.status === "Published").length };
  });
}

const inOrder = (days: Module[]) => [...days].sort((a, b) => (a.day ?? 999) - (b.day ?? 999) || a.createdAt.localeCompare(b.createdAt));

/** Every day of a programme, drafts too. */
export const listDays = async (programmeId: string): Promise<Module[]> => inOrder(await (await db()).modules.find({ where: { programme: programmeId } }));

export async function getProgramme(id: string): Promise<{ row: Programme; body: string; days: Module[]; enrolled: number } | null> {
  const store = await db();
  const row = await store.programmes.get(id);
  if (!row) return null;
  const [body, days, enrolments] = await Promise.all([store.programmes.readBody(id), listDays(id), store.enrolments.find({ where: { programme: id } })]);
  return { row, body, days, enrolled: enrolments.filter(({ status }) => status === "Active" || status === "Completed").length };
}

export async function createProgramme({ name, kind, pillar }: NewProgrammeValues): Promise<Saved> {
  const store = await db();
  const address = await slugFor("programmes", null, "", name);
  if ("taken" in address) return problem("name", address.taken);
  const order = Math.max(0, ...(await store.programmes.find()).map((row) => row.order ?? 0)) + 1;
  const row = await store.programmes.insert({ name, kind, pillar, slug: address.slug, status: "Draft", price: 0, order, language: LANGUAGE });
  return { id: row.id };
}

export async function saveProgramme(id: string, values: ProgrammeValues): Promise<Saved> {
  const store = await db();
  const row = await store.programmes.get(id);
  if (!row) return gone;
  const address = await slugFor("programmes", row, values.slug, values.name);
  if ("taken" in address) return problem("slug", address.taken);
  const [domains, contributors] = await Promise.all([known("domains", values.domains), known("contributors", values.contributors)]);
  await store.programmes.update(id, {
    name: values.name,
    slug: address.slug,
    kind: values.kind,
    pillar: values.pillar,
    domains,
    price: numberOf(values.price) ?? 0,
    summary: values.summary,
    objectives: values.objectives.trim(),
    audience: values.audience,
    contributors,
    reviewedBy: values.reviewedBy,
    aiDraft: values.aiDraft,
    featured: values.featured,
    order: numberOf(values.order),
  });
  await saveBody("programmes", id, values.introduction);
  return { id };
}

/**
 * Saves a long text, unless it holds files that were added in Notion. Their addresses here are only
 * good for an hour, so writing them back could break them. Such a text is edited in Notion.
 */
async function saveBody(table: "programmes" | "modules" | "articles", id: string, text: string): Promise<void> {
  const store = await db();
  const before = await store[table].readBody(id);
  const next = text.replace(/\r\n/g, "\n").trim();
  if (before.trim() === next || hasFiles(before)) return;
  await store[table].writeBody(id, next);
}

/** Whether a text holds files that are kept inside its page in Notion. */
export const hasFiles = (body: string): boolean => listMedia(parseBlocks(body)).some(isTemporary);

/** What is still missing before learners can see a programme. */
export function missingIn(row: Pick<Programme, "summary" | "pillar" | "slug">, publishedDays: number): string[] {
  return [
    ...(row.summary.trim() ? [] : ["Write a summary."]),
    ...(row.pillar ? [] : ["Choose a pillar."]),
    ...(publishedDays > 0 ? [] : ["Publish at least one day."]),
  ];
}

/** What is still missing before learners can see a day. */
export function missingInDay(body: string): string[] {
  const lesson = splitLesson(body);
  return [
    ...(lesson.introduction || lesson.reading || lesson.media ? [] : ["Write an introduction or something to read."]),
    ...(lesson.reflect || lesson.practise || lesson.journal ? [] : ["Add a question, a practical activity or a journal prompt."]),
  ];
}

/** Publishes a programme, together with those of its draft days that are ready if `withDays` is set. */
export async function publishProgramme(id: string, withDays: boolean): Promise<Saved> {
  const store = await db();
  const row = await store.programmes.get(id);
  if (!row) return gone;
  const days = await listDays(id);
  let published = days.filter((day) => day.status === "Published").length;
  if (withDays) {
    for (const day of days.filter((item) => item.status === "Draft")) {
      if (missingInDay(await store.modules.readBody(day.id)).length) continue;
      await store.modules.update(day.id, { status: "Published" });
      published++;
    }
  }
  const missing = missingIn(row, published);
  if (missing.length) return problem("form", missing.join(" "));
  await store.programmes.update(id, { status: "Published" });
  return { id };
}

/**
 * Takes a programme off the site. "Archived" keeps it open for people who are enrolled. "Draft" hides
 * it from everyone, so it is only possible while nobody is enrolled.
 */
export async function unpublishProgramme(id: string): Promise<Saved & { status?: Status }> {
  const programme = await getProgramme(id);
  if (!programme) return gone;
  const status = programme.enrolled > 0 ? "Archived" : "Draft";
  await (await db()).programmes.update(id, { status });
  return { id, status };
}

/* Days */

export interface DayDetails {
  row: Module;
  programme: Programme;
  lesson: Lesson;
  /** The text holds files that were added in Notion, so it can only be edited there. */
  locked: boolean;
  place: number;
  count: number;
}

export async function getDay(programmeId: string, id: string): Promise<DayDetails | null> {
  const store = await db();
  const [row, programme] = await Promise.all([store.modules.get(id), store.programmes.get(programmeId)]);
  if (!row || !programme || !row.programme.includes(programme.id)) return null;
  const [body, days] = await Promise.all([store.modules.readBody(id), listDays(programme.id)]);
  return { row, programme, lesson: splitLesson(body), locked: hasFiles(body), place: days.findIndex((day) => day.id === id) + 1, count: days.length };
}

const inProgramme = <T>(programmeId: string, work: () => Promise<T>) => oneAtATime(`days|${programmeId}`, work);

export function addDay(programmeId: string, name: string): Promise<Saved> {
  return inProgramme(programmeId, async () => {
    const store = await db();
    const programme = await store.programmes.get(programmeId);
    if (!programme) return gone;
    const days = await listDays(programmeId);
    const taken = new Set(days.map((day) => day.slug));
    const base = slugify(name) || `day-${Date.now().toString(36)}`;
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    const row = await store.modules.insert({ name, slug, programme: [programmeId], day: Math.max(0, ...days.map((day) => day.day ?? 0)) + 1, status: "Draft", minutes: 15 });
    return { id: row.id };
  });
}

export async function saveDay(id: string, values: DayValues): Promise<Saved> {
  const store = await db();
  if (!(await store.modules.get(id))) return gone;
  await store.modules.update(id, { name: values.name, minutes: numberOf(values.minutes), objective: values.objective });
  await saveBody("modules", id, joinLesson(Object.fromEntries(LESSON_PARTS.map((part) => [part, values[part].replace(/\r\n/g, "\n")])) as Lesson));
  return { id };
}

export async function setDayPublished(id: string, published: boolean): Promise<Saved> {
  const store = await db();
  const row = await store.modules.get(id);
  if (!row) return gone;
  if (published) {
    const missing = missingInDay(await store.modules.readBody(id));
    if (missing.length) return problem("form", missing.join(" "));
  } else if (row.programme[0]) {
    const programme = await store.programmes.get(row.programme[0]);
    const others = (await listDays(row.programme[0])).filter((day) => day.id !== id && day.status === "Published");
    if (programme?.status === "Published" && !others.length) return problem("form", "This is the last published day. Take the programme off the site first.");
  }
  await store.modules.update(id, { status: published ? "Published" : "Draft" });
  return { id };
}

/** Moves a day to another place, counted from 1, and numbers all days again. */
export function moveDay(programmeId: string, id: string, place: number): Promise<Saved> {
  return inProgramme(programmeId, async () => {
    const { modules } = await db();
    const days = await listDays(programmeId);
    const from = days.findIndex((day) => day.id === id);
    if (from < 0) return gone;
    const [moved] = days.splice(from, 1);
    days.splice(Math.min(Math.max(place, 1), days.length + 1) - 1, 0, moved);
    await Promise.all(days.map((day, i) => (day.day === i + 1 ? null : modules.update(day.id, { day: i + 1 }))));
    return { id };
  });
}

/* Domains, contributors and articles */

export const listDomains = async (): Promise<Domain[]> => (await (await db()).domains.find()).sort(byOrder);
export const listContributors = async (): Promise<Contributor[]> => (await (await db()).contributors.find()).sort(byOrder);
export const listArticles = async (): Promise<Article[]> =>
  (await (await db()).articles.find()).sort((a, b) => (b.publishedOn ?? "9").localeCompare(a.publishedOn ?? "9") || a.name.localeCompare(b.name));

export async function saveDomain(id: string | null, values: DomainValues): Promise<Saved> {
  const { domains } = await db();
  const row = id ? await domains.get(id) : null;
  if (id && !row) return gone;
  const address = await slugFor("domains", row, values.slug, values.name);
  if ("taken" in address) return problem("slug", address.taken);
  const content = { name: values.name, slug: address.slug, pillar: values.pillar, summary: values.summary, order: numberOf(values.order) };
  return { id: (row ? await domains.update(row.id, content) : await domains.insert({ ...content, status: "Draft", language: LANGUAGE })).id };
}

export async function saveContributor(id: string | null, values: ContributorValues): Promise<Saved> {
  const { contributors } = await db();
  const row = id ? await contributors.get(id) : null;
  if (id && !row) return gone;
  const address = await slugFor("contributors", row, values.slug, values.name);
  if ("taken" in address) return problem("slug", address.taken);
  const content = { name: values.name, slug: address.slug, work: values.work, about: values.about.trim(), website: values.website, order: numberOf(values.order) };
  return { id: (row ? await contributors.update(row.id, content) : await contributors.insert({ ...content, status: "Draft", language: LANGUAGE })).id };
}

export async function getArticle(id: string): Promise<{ row: Article; body: string; locked: boolean } | null> {
  const { articles } = await db();
  const row = await articles.get(id);
  if (!row) return null;
  const body = await articles.readBody(id);
  return { row, body, locked: hasFiles(body) };
}

export async function saveArticle(id: string | null, values: ArticleValues): Promise<Saved> {
  const { articles } = await db();
  const row = id ? await articles.get(id) : null;
  if (id && !row) return gone;
  const address = await slugFor("articles", row, values.slug, values.name);
  if ("taken" in address) return problem("slug", address.taken);
  const [domains, contributors] = await Promise.all([known("domains", values.domains), known("contributors", values.contributors)]);
  const content = {
    name: values.name,
    slug: address.slug,
    kind: values.kind,
    pillar: values.pillar,
    domains,
    knowledge: values.knowledge,
    summary: values.summary,
    minutes: numberOf(values.minutes),
    link: values.link,
    contributors,
    reviewedBy: values.reviewedBy,
    aiDraft: values.aiDraft,
    publishedOn: values.publishedOn || null,
    featured: values.featured,
  };
  if (!row) return { id: (await articles.insert({ ...content, status: "Draft", language: LANGUAGE }, values.body.trim())).id };
  await articles.update(row.id, content);
  await saveBody("articles", row.id, values.body);
  return { id: row.id };
}

/** Shows or hides a domain, a contributor or an article. */
export async function setPublished(table: "domains" | "contributors" | "articles", id: string, published: boolean): Promise<Saved> {
  const store = await db();
  const row = await store[table].get(id);
  if (!row) return gone;
  const status = published ? "Published" : "Draft";
  if (table !== "articles") {
    await store[table].update(id, { status });
    return { id };
  }
  const article = row as Article;
  if (published) {
    const missing = [
      ...(article.summary.trim() ? [] : ["Write a summary."]),
      ...(article.link || article.file.length || (await store.articles.readBody(id)).trim() ? [] : ["Write the article, or add a link or a file."]),
    ];
    if (missing.length) return problem("form", missing.join(" "));
  }
  await store.articles.update(id, { status, ...(published && !article.publishedOn ? { publishedOn: dayInIndia() } : {}) });
  return { id };
}

/** Moves a draft to the trash in Notion. What has been published can only be hidden. */
export async function removeDraft(table: Named | "modules", id: string): Promise<Saved> {
  const store = await db();
  const row = await store[table].get(id);
  if (!row) return gone;
  if (row.status !== "Draft") return problem("form", "Only a draft can be deleted. Take it off the site first.");
  if (table === "programmes") {
    if ((await store.enrolments.find({ where: { programme: id }, limit: 1 })).length) return problem("form", "People have enrolled in this programme, so it cannot be deleted.");
    for (const day of await listDays(id)) await store.modules.remove(day.id);
  }
  await store[table].remove(id);
  return { id };
}

/* Files */

/** Where files can be added, and which kinds. */
export const FILE_PLACES = {
  modules: { field: "materials", kinds: ["document", "picture", "sound"], many: true },
  articles: { field: "file", kinds: ["document", "picture", "sound", "film"], many: true },
  contributors: { field: "photo", kinds: ["picture"], many: false },
} as const satisfies Record<string, { field: string; kinds: readonly UploadKind[]; many: boolean }>;
export type FilePlace = keyof typeof FILE_PLACES;

export const isFilePlace = (value: string): value is FilePlace => value in FILE_PLACES;

async function readFiles(place: FilePlace, id: string): Promise<StoredFile[] | null> {
  const store = await db();
  if (place === "modules") return (await store.modules.get(id))?.materials ?? null;
  if (place === "articles") return (await store.articles.get(id))?.file ?? null;
  return (await store.contributors.get(id))?.photo ?? null;
}

async function writeFiles(place: FilePlace, id: string, files: StoredFile[]): Promise<void> {
  const store = await db();
  if (place === "modules") await store.modules.update(id, { materials: files });
  else if (place === "articles") await store.articles.update(id, { file: files });
  else await store.contributors.update(id, { photo: files });
}

/** A name that is safe in an address and in Markdown, and that no other file of the row has. */
export function fileName(wanted: string, taken: readonly string[]): string {
  const [, stem = "file", ending = ""] = /^(.*?)(\.[a-z0-9]+)$/i.exec(wanted.split(/[\\/]/).pop() ?? "") ?? [];
  const clean = stem.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
  let name = `${clean}${ending.toLowerCase()}`;
  for (let i = 2; taken.includes(name); i++) name = `${clean}-${i}${ending.toLowerCase()}`;
  return name;
}

export function addFile(place: FilePlace, id: string, file: File): Promise<Saved> {
  const { kinds, many } = FILE_PLACES[place];
  return oneAtATime(`files|${id}`, async () => {
    const wrong = fileProblem(file, kinds);
    if (wrong) return problem("file", wrong);
    const files = await readFiles(place, id);
    if (!files) return gone;
    const kept = many ? files : [];
    const name = fileName(file.name, kept.map((item) => item.name));
    const uploadId = await uploadFile(await notion(), file, name);
    await writeFiles(place, id, [...kept, { name, uploadId, url: "", expires: null }]);
    return { id };
  });
}

export function removeFile(place: FilePlace, id: string, name: string): Promise<Saved> {
  return oneAtATime(`files|${id}`, async () => {
    const files = await readFiles(place, id);
    if (!files) return gone;
    await writeFiles(place, id, files.filter((file) => file.name !== name));
    return { id };
  });
}
