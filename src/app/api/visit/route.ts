import { after } from "next/server";
import { defaultLang } from "@/i18n/config";
import { getCatalogue } from "@/server/catalogue";
import { countView, saveVisits } from "@/server/visits";

const PROGRAMS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|python/i;

/** A page says that it was opened. Nothing about the visitor is read, kept or sent on. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (request.headers.get("sec-fetch-site") !== "same-origin" || PROGRAMS.test(request.headers.get("user-agent") ?? "bot")) return done;
  const sent = (await request.json().catch(() => null)) as { path?: unknown; visit?: unknown } | null;
  if (typeof sent?.path !== "string") return done;
  const slug = /^(?:\/[a-z]{2})?\/programmes\/([a-z0-9-]{1,100})\/?$/.exec(sent.path)?.[1];
  const known = slug && (await getCatalogue(defaultLang)).programmes.some((programme) => programme.slug === slug);
  countView({ visit: sent.visit === true, programme: known ? slug : undefined });
  after(() => saveVisits());
  return done;
}
