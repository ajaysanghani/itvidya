import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pillarCloth } from "@/components/cloths";
import { JsonLd } from "@/components/json-ld";
import { Knots } from "@/components/knots";
import { Link } from "@/components/link";
import { EnrolBox, EnrolBoxView } from "@/components/programme/enrol-box";
import { ProgrammeRow } from "@/components/programme-row";
import { ReviewNote } from "@/components/review-note";
import { Prose } from "@/components/prose";
import { PageFrame } from "@/components/site/page-frame";
import { currentLang, getText } from "@/i18n";
import { defaultLang, localPath } from "@/i18n/config";
import { price } from "@/lib/format";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { getBody, getCatalogue, type DayInfo, type ProgrammeInfo } from "@/server/catalogue";
import { site } from "@/site";

/** Built ahead of time as a whole, so there is no empty frame to show first. */
export const instant = false;

export async function generateStaticParams() {
  return (await getCatalogue(defaultLang)).programmes.map(({ slug }) => ({ slug }));
}

async function load(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const lang = await currentLang();
  const catalogue = await getCatalogue(lang);
  return { ...catalogue, lang, programme: catalogue.programmes.find((item) => item.slug === slug) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/programmes/[slug]">): Promise<Metadata> {
  const { programme, lang } = await load(params);
  if (!programme) return {};
  return pageMetadata({
    title: programme.name,
    description: programme.summary,
    path: `/programmes/${programme.slug}`,
    lang,
    image: `/share/programme/${programme.slug}`,
  });
}

/** Long programmes are easier to take in week by week. */
function weeks(days: DayInfo[]): DayInfo[][] {
  if (days.length <= 8) return [days];
  return Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));
}

/** The programmes that are closest: they share domains, or at least the pillar. */
function related(programme: ProgrammeInfo, all: ProgrammeInfo[]): ProgrammeInfo[] {
  const closeness = (other: ProgrammeInfo) =>
    other.domains.filter((slug) => programme.domains.includes(slug)).length * 2 + (other.pillar === programme.pillar ? 1 : 0);
  return all
    .filter((other) => other.open && other.slug !== programme.slug)
    .sort((a, b) => closeness(b) - closeness(a))
    .slice(0, 2);
}

export default async function ProgrammePage({ params }: PageProps<"/[lang]/programmes/[slug]">) {
  const { programme, programmes, domains, contributors, lang } = await load(params);
  if (!programme) notFound();
  const text = await getText();
  const words = text.programme;
  const body = await getBody("programmes", programme.id);
  const people = contributors.filter((person) => programme.contributors.includes(person.slug));
  const areas = domains.filter((domain) => programme.domains.includes(domain.slug));
  const groups = weeks(programme.days);
  const address = absoluteUrl(localPath(lang, `/programmes/${programme.slug}`));

  return (
    <PageFrame>
      <header className="cloth" data-cloth={pillarCloth[programme.pillar]}>
        <div className="wrap grid items-center gap-x-14 gap-y-10 py-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:py-20">
          <div>
            <p>
              <Link href={`/domains#${text.pillars[programme.pillar].slug}`} className="link text-on-ground-soft">
                {programme.pillar}
              </Link>
            </p>
            <h1 className="mt-3 text-title-xl">{programme.name}</h1>
            <p className="mt-5 max-w-[34rem] text-lead text-on-ground-soft">{programme.summary}</p>
            <ul className="mt-7 flex flex-wrap gap-x-8 gap-y-1 font-semibold">
              <li>{words.days(programme.days.length)}</li>
              <li>{words.minutesADay(programme.minutes)}</li>
              <li>{programme.price ? price(programme.price, lang) : words.free}</li>
            </ul>
          </div>
          <div className="mx-auto w-full max-w-52 sm:max-w-60 lg:max-w-80">
            <Knots days={programme.days.length} tie />
          </div>
        </div>
      </header>

      <div className="wrap grid gap-x-16 gap-y-12 pt-10 pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:pt-16 lg:pb-32">
        <aside className="lg:order-2">
          <div className="border bg-paper p-6 lg:sticky lg:top-8 lg:p-8">
            <Suspense fallback={<EnrolBoxView programme={programme} />}>
              <EnrolBox programme={programme} />
            </Suspense>
            <ul className="mt-6 space-y-2 border-t pt-5 text-note">
              <li>{words.pace}</li>
              <li>{words.care}</li>
            </ul>
          </div>
        </aside>

        <div className="space-y-16 lg:order-1 lg:space-y-24">
          <Prose markdown={body} files={`/api/media/programmes/${programme.id}/text`} className="max-w-[40rem] text-lead" />

          {programme.objectives.length > 0 && (
            <section>
              <h2 className="text-title-l">{words.objectives}</h2>
              <ul className="mt-6 max-w-[44rem] divide-y border-y">
                {programme.objectives.map((objective) => (
                  <li key={objective} className="py-3.5">
                    {objective}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-title-l">{words.curriculum}</h2>
            {groups.map((days, i) => (
              <div key={i} className="mt-8">
                {groups.length > 1 && <h3 className="mb-3 text-title-s">{words.week(i + 1)}</h3>}
                <ol className="divide-y border-y">
                  {days.map((day) => (
                    <li key={day.slug} className="grid grid-cols-[2.75rem_1fr] gap-x-3 py-5 sm:grid-cols-[3.5rem_1fr_auto] sm:gap-x-5">
                      <span className="font-heading text-title-m leading-none text-indigo" aria-hidden="true">
                        {day.day}
                      </span>
                      <div>
                        <p className="font-heading text-title-s">
                          <span className="sr-only">{words.day(day.day)}: </span>
                          {day.name}
                        </p>
                        {day.objective && <p className="mt-1 text-ink-soft">{day.objective}</p>}
                        {day.day === 1 && (
                          <p className="mt-2">
                            <Link href={`/programmes/${programme.slug}/preview`} className="link font-semibold text-indigo">
                              {words.readFirst}
                            </Link>
                          </p>
                        )}
                      </div>
                      {day.minutes > 0 && <p className="hidden text-note text-ink-soft sm:block">{words.minutes(day.minutes)}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </section>

          {programme.audience && (
            <section>
              <h2 className="text-title-l">{words.audience}</h2>
              <p className="mt-5 max-w-[40rem] text-lead">{programme.audience}</p>
            </section>
          )}

          <section>
            <h2 className="text-title-l">{words.by}</h2>
            {people.map((person) => (
              <div key={person.slug} className="mt-5 max-w-[40rem]">
                <p className="font-heading text-title-s">
                  <Link href={`/contributors#${person.slug}`} className="link">
                    {person.name}
                  </Link>
                </p>
                <p className="mt-1">{person.work}</p>
              </div>
            ))}
            <ReviewNote reviewedBy={programme.reviewedBy} aiDraft={programme.aiDraft} className="mt-6 max-w-[40rem]" />
          </section>

          {areas.length > 0 && (
            <section>
              <h2 className="text-title-s">{words.domains}</h2>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
                {areas.map((domain) => (
                  <li key={domain.slug}>
                    <Link href={`/domains/${domain.slug}`} className="link">
                      {domain.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <section className="border-t bg-paper">
        <div className="wrap band">
          <h2 className="text-title-l">{words.more}</h2>
          <div className="mt-10 space-y-14">
            {related(programme, programmes).map((other) => (
              <ProgrammeRow key={other.slug} programme={other} />
            ))}
          </div>
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          "@id": address,
          url: address,
          name: programme.name,
          description: programme.summary,
          inLanguage: lang,
          provider: { "@type": "EducationalOrganization", "@id": `${site.url}/#organization`, name: site.name, url: site.url },
          offers: [
            { "@type": "Offer", category: programme.price ? "Paid" : "Free", price: programme.price, priceCurrency: "INR", url: address },
          ],
          hasCourseInstance: [
            { "@type": "CourseInstance", courseMode: "Online", courseWorkload: `PT${programme.minutes * programme.days.length}M` },
          ],
        }}
      />
      <JsonLd
        data={breadcrumbs([
          { name: text.nav.explore, url: absoluteUrl(localPath(lang, "/explore")) },
          { name: programme.name, url: address },
        ])}
      />
    </PageFrame>
  );
}
