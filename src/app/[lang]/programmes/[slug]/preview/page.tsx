import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pillarCloth } from "@/components/cloths";
import { LessonText } from "@/components/lesson/lesson-text";
import { Link } from "@/components/link";
import { PageFrame } from "@/components/site/page-frame";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { defaultLang } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";
import { findProgramme, getBody, getOpenProgrammes } from "@/server/catalogue";

/** The first day of a programme, open to everyone, so that people know what they are choosing. */

/** Built ahead of time as a whole, so there is no empty frame to show first. */
export const instant = false;

export async function generateStaticParams() {
  return (await getOpenProgrammes(defaultLang)).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/programmes/[slug]/preview">): Promise<Metadata> {
  const { slug } = await params;
  const lang = await currentLang();
  const programme = await findProgramme(lang, slug);
  if (!programme) return {};
  const [first] = programme.days;
  const { programme: words } = await getText();
  return pageMetadata({
    title: `${first.name}: ${words.day(1)}, ${programme.name}`,
    description: first.objective || programme.summary,
    path: `/programmes/${slug}/preview`,
    lang,
    image: `/share/programme/${slug}`,
  });
}

export default async function PreviewPage({ params }: PageProps<"/[lang]/programmes/[slug]/preview">) {
  const { slug } = await params;
  const programme = await findProgramme(await currentLang(), slug);
  if (!programme?.open) notFound();
  const [first] = programme.days;
  const { programme: words } = await getText();
  const back = `/programmes/${programme.slug}`;

  return (
    <PageFrame>
      <header className="cloth" data-cloth={pillarCloth[programme.pillar]}>
        <div className="wrap py-10 lg:py-14">
          <p className="text-on-ground-soft">
            <Link href={back} className="link">
              {programme.name}
            </Link>
            , {words.dayOf(1, programme.days.length)}
          </p>
          <h1 className="mt-3 max-w-[24ch] text-title-l">{first.name}</h1>
        </div>
      </header>
      <div className="wrap py-12 lg:py-20">
        <LessonText day={first} markdown={await getBody("modules", first.id)} />
        <section className="mt-16 max-w-[42rem] border-t pt-10">
          <h2 className="text-title-m">{words.previewEnd(programme.days.length - 1)}</h2>
          <p className="mt-3 text-lead">{words.previewBody}</p>
          <Button asChild size="large" className="mt-6">
            <Link href={back}>{words.previewBack(programme.name)}</Link>
          </Button>
        </section>
      </div>
    </PageFrame>
  );
}
