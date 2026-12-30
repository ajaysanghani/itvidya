import fs from "node:fs";
import path from "node:path";
import { asList, asText, parseFrontMatter, readFields } from "@/lib/front-matter";
import { slugify } from "@/lib/slug";
import type { Store } from "./notion/store";
import { KNOWLEDGE_KINDS, PILLARS, type KnowledgeKind, type Pillar } from "./schema";

/**
 * The content the platform starts with, from the files in content/. `npm run notion:setup` copies it
 * into Notion once. From then on Notion is the place to edit it, and these files are only the first version.
 */

export interface LaunchContent {
  domains: { slug: string; name: string; summary: string; pillar: Pillar }[];
  contributors: { slug: string; name: string; work: string; about: string; website: string }[];
  programmes: {
    name: string;
    slug: string;
    kind: "Programme" | "Challenge";
    pillar: Pillar;
    domains: string[];
    price: number;
    summary: string;
    objectives: string;
    audience: string;
    featured: boolean;
    body: string;
    modules: { name: string; slug: string; minutes: number; objective: string; body: string }[];
  }[];
  articles: {
    name: string;
    slug: string;
    kind: "Article" | "Video" | "Audio" | "Download";
    pillar: Pillar;
    domains: string[];
    knowledge: KnowledgeKind[];
    minutes: number;
    summary: string;
    link: string;
    featured: boolean;
    order: number;
    body: string;
  }[];
}

function pillarOf(value: string, file: string): Pillar {
  const pillar = PILLARS.find((name) => name === value);
  if (!pillar) throw new Error(`${file}: "${value}" is not a pillar.`);
  return pillar;
}

const read = (...parts: string[]) => fs.readFileSync(path.join(...parts), "utf8").replace(/\r\n/g, "\n");
const list = (dir: string) => fs.readdirSync(dir).filter((file) => file.endsWith(".md")).sort();

/** Splits a programme file into its days. Each day starts with "# Name" and a few `key: value` lines. */
function readDays(body: string, file: string) {
  const [introduction, ...days] = body.split(/^# (?=\S)/m);
  return {
    introduction: introduction.trim(),
    modules: days.map((day) => {
      const [name, ...lines] = day.split("\n");
      const { data, used } = readFields(lines);
      if (!data.objective || !data.minutes) throw new Error(`${file}: "${name}" needs minutes and an objective.`);
      return {
        name: name.trim(),
        slug: asText(data.slug) || slugify(name),
        minutes: Number(data.minutes),
        objective: asText(data.objective),
        body: lines.slice(used).join("\n").trim(),
      };
    }),
  };
}

export const contentFolder = () => path.join(/*turbopackIgnore: true*/ process.cwd(), "content");

/** The five programmes of the brief come first, in the brief's order, and then the short challenges. */
const PROGRAMME_ORDER = ["know-yourself", "inner-transformation", "integral-thinking", "better-relationships", "conscious-leadership"];
const rank = (slug: string) => (PROGRAMME_ORDER.indexOf(slug) + 1 || PROGRAMME_ORDER.length + 1);

export function readLaunchContent(folder = contentFolder()): LaunchContent {
  const groups = JSON.parse(read(folder, "domains.json")) as { pillar: string; domains: Omit<LaunchContent["domains"][number], "pillar">[] }[];

  const programmes = list(path.join(folder, "programmes")).map((file): LaunchContent["programmes"][number] => {
    const { data, body } = parseFrontMatter(read(folder, "programmes", file));
    const { introduction, modules } = readDays(body, file);
    return {
      name: asText(data.name),
      slug: file.replace(/\.md$/, ""),
      kind: data.kind === "Challenge" ? "Challenge" : "Programme",
      pillar: pillarOf(asText(data.pillar), file),
      domains: asList(data.domains),
      price: Number(data.price),
      summary: asText(data.summary),
      objectives: asText(data.objectives),
      audience: asText(data.audience),
      featured: data.featured === "yes",
      body: introduction,
      modules,
    };
  });

  const articles = list(path.join(folder, "articles")).map((file): LaunchContent["articles"][number] => {
    const { data, body } = parseFrontMatter(read(folder, "articles", file));
    const kind = asText(data.kind);
    return {
      name: asText(data.name),
      slug: file.replace(/\.md$/, ""),
      kind: kind === "Video" || kind === "Audio" || kind === "Download" ? kind : "Article",
      pillar: pillarOf(asText(data.pillar), file),
      domains: asList(data.domains),
      knowledge: KNOWLEDGE_KINDS.filter((item) => asList(data.knowledge).includes(item)),
      minutes: Number(data.minutes) || 0,
      summary: asText(data.summary),
      link: asText(data.link),
      featured: data.featured === "yes",
      order: Number(data.order) || 0,
      body,
    };
  });

  return {
    domains: groups.flatMap((group) => group.domains.map((domain) => ({ ...domain, pillar: pillarOf(group.pillar, "domains.json") }))),
    contributors: JSON.parse(read(folder, "contributors.json")),
    programmes: programmes.sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name)),
    articles: articles.sort((a, b) => a.order - b.order),
  };
}

/** Copies the launch content into empty places. Anything whose slug already exists is left as it is. */
export async function seed(store: Store, content: LaunchContent, today: string, log: (line: string) => void = () => {}) {
  const published = { status: "Published", language: "English" } as const;
  const known = async (table: "domains" | "contributors" | "programmes" | "articles") =>
    new Map((await store[table].find()).map((row) => [row.slug, row.id]));

  const domains = await known("domains");
  for (const [i, { slug, name, summary, pillar }] of content.domains.entries()) {
    if (domains.has(slug)) continue;
    domains.set(slug, (await store.domains.insert({ name, slug, summary, pillar, order: i + 1, ...published })).id);
  }
  log(`Domains: ${domains.size}.`);

  const contributors = await known("contributors");
  for (const [i, person] of content.contributors.entries()) {
    if (contributors.has(person.slug)) continue;
    contributors.set(person.slug, (await store.contributors.insert({ ...person, order: i + 1, ...published })).id);
  }
  const authors = [contributors.get(content.contributors[0]?.slug)].filter((id) => id !== undefined);

  const ids = (slugs: string[], where: string) =>
    slugs.map((slug) => {
      const id = domains.get(slug);
      if (!id) throw new Error(`${where} names the domain "${slug}", which does not exist.`);
      return id;
    });

  const programmes = await known("programmes");
  for (const [i, { modules, body, domains: areas, ...programme }] of content.programmes.entries()) {
    if (programmes.has(programme.slug)) continue;
    // Saved as a draft first, so that a programme never appears without its days.
    const row = await store.programmes.insert(
      { ...programme, domains: ids(areas, programme.slug), contributors: authors, aiDraft: true, order: i + 1, language: "English", status: "Draft" },
      body,
    );
    for (const [day, { body: lesson, ...details }] of modules.entries()) {
      await store.modules.insert({ ...details, programme: [row.id], day: day + 1, status: "Published" }, lesson);
    }
    await store.programmes.update(row.id, { status: "Published" });
    log(`Programme: ${programme.name}, ${modules.length} days.`);
  }

  const articles = await known("articles");
  let added = 0;
  for (const { body, domains: areas, order: _order, ...article } of content.articles) {
    if (articles.has(article.slug)) continue;
    await store.articles.insert(
      { ...article, domains: ids(areas, article.slug), contributors: authors, aiDraft: true, publishedOn: today, ...published },
      body,
    );
    added++;
  }
  log(`Articles: ${articles.size + added}.`);
}
