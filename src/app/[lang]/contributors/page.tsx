import type { Metadata } from "next";
import { Link } from "@/components/link";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import { getCatalogue } from "@/server/catalogue";

export async function generateMetadata(): Promise<Metadata> {
  const { contributors } = await getText();
  return pageMetadata({ title: contributors.title, description: contributors.lead, path: "/contributors", lang: await currentLang() });
}

export default async function ContributorsPage() {
  const { contributors: text, contribute, programme: words } = await getText();
  const { contributors, programmes, articles } = await getCatalogue(await currentLang());

  return (
    <PageFrame>
      <PageHeading title={text.title} lead={text.lead} />
      <div className="wrap pb-20 lg:pb-32">
        <ul className="divide-y border-y">
          {contributors.map((person) => {
            const works = programmes.filter((programme) => programme.open && programme.contributors.includes(person.slug));
            const reads = articles.filter((article) => article.contributors.includes(person.slug)).length;
            return (
              <li key={person.slug} id={person.slug} className="grid gap-x-12 gap-y-5 py-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
                <div>
                  {person.hasPhoto && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/media/contributors/${person.id}/photo/0`} alt="" loading="lazy" className="mb-5 aspect-square w-40 object-cover" />
                  )}
                  <h2 className="text-title-m">{person.name}</h2>
                  <p className="text-ink-soft">{person.work}</p>
                </div>
                <div className="max-w-[42rem]">
                  <p className="text-lead whitespace-pre-line">{person.about}</p>
                  {person.website && (
                    <p className="mt-4">
                      <a href={person.website} target="_blank" rel="noopener noreferrer" className="link text-indigo">
                        {text.website}
                      </a>
                    </p>
                  )}
                  {(works.length > 0 || reads > 0) && (
                    <div className="mt-6 text-note">
                      <h3 className="font-text font-semibold tracking-normal">{text.wrote}</h3>
                      <ul className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1">
                        {works.map((programme) => (
                          <li key={programme.slug}>
                            <Link href={`/programmes/${programme.slug}`} className="link">
                              {programme.name}
                            </Link>
                          </li>
                        ))}
                        {reads > 0 && (
                          <li>
                            <Link href="/articles" className="link">
                              {words.articles(reads)}
                            </Link>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-14 max-w-[38rem]">
          <p className="text-lead">{text.invite}</p>
          <Button asChild className="mt-6">
            <Link href="/contribute">{contribute.title}</Link>
          </Button>
        </div>
      </div>
    </PageFrame>
  );
}
