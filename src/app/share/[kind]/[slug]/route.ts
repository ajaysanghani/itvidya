import { pillarCloth } from "@/components/cloths";
import { textIn } from "@/i18n";
import { defaultLang } from "@/i18n/config";
import { renderShareImage } from "@/lib/images";
import { getCatalogue } from "@/server/catalogue";

/** The picture that is shown when someone shares a page: /share/site/home, /share/programme/…, /share/article/… */
async function draw(kind: string, slug: string): Promise<Response | undefined> {
  const text = textIn(defaultLang);
  if (kind === "site") return slug === "home" ? renderShareImage({ title: text.home.title, note: text.home.lead }) : undefined;

  const { programmes, articles } = await getCatalogue(defaultLang);
  if (kind === "programme") {
    const programme = programmes.find((item) => item.slug === slug);
    return (
      programme &&
      renderShareImage({
        title: programme.name,
        note: `${text.programme.days(programme.days.length)}. ${text.programme.minutesADay(programme.minutes)}.`,
        days: programme.days.length,
        cloth: pillarCloth[programme.pillar],
      })
    );
  }
  if (kind === "article") {
    const article = articles.find((item) => item.slug === slug);
    return article && renderShareImage({ title: article.name, days: 1, cloth: pillarCloth[article.pillar] });
  }
  return undefined;
}

export async function GET(_request: Request, { params }: RouteContext<"/share/[kind]/[slug]">) {
  const { kind, slug } = await params;
  const picture = await draw(kind, slug);
  if (!picture) return new Response(null, { status: 404 });
  picture.headers.set("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800");
  return picture;
}
