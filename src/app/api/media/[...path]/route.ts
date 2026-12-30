import { openFile } from "@/data";
import { safeUrl } from "@/lib/markdown";
import { log } from "@/server/log";
import { findFile, mayOpen, MEDIA_TABLES } from "@/server/media";

const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

const isPicture = (url: string) => /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url);

/** /api/media/{table}/{id}/{part}/{number} */
export async function GET(_request: Request, { params }: RouteContext<"/api/media/[...path]">) {
  const { path } = await params;
  const [name, id, part, number] = path;
  const table = MEDIA_TABLES.find((item) => item === name);
  if (path.length !== 4 || !table || !/^[0-9a-f-]{32,36}$/i.test(id) || !/^\d{1,3}$/.test(number)) return missing();

  try {
    const who = await mayOpen(table, id);
    if (who === "nobody") return missing();
    const url = await findFile(table, id, part, Number(number));
    const local = url?.startsWith("standin:");
    if (!url || (!local && !safeUrl(url))) return missing();

    // Recordings, videos and documents come straight from where they are kept, which also lets people skip ahead.
    if (!local && !(who === "everyone" && isPicture(url))) {
      return new Response(null, { status: 307, headers: { Location: url, "Cache-Control": "private, max-age=300" } });
    }

    const file = await openFile(url);
    if (!file.ok || !file.body) return missing();
    return new Response(file.body, {
      headers: {
        "Content-Type": file.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": who === "everyone" ? "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" : "private, max-age=600",
        // A file is never allowed to act as a page of this site.
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch (error) {
    log.error("media", error, { table });
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
