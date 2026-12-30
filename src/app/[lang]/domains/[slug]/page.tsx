import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleRow } from "@/components/article-row";
import { pillarCloth } from "@/components/cloths";
import { JsonLd } from "@/components/json-ld";
import { Link } from "@/components/link";
import { ProgrammeRow } from "@/components/programme-row";
import { PageFrame } from "@/components/site/page-frame";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { defaultLang, localPath } from "@/i18n/config";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { getCatalogue } from "@/server/catalogue";

/** Built ahead of time as a whole, so there is no empty frame to show first. */
export const instant = false;

export async function generateStaticParams() {
  return (await getCatalogue(defaultLang)).domains.map(({ slug }) => ({ slug }));
}

async function load(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const lang = await currentLang();
  const catalogue = await getCatalogue(lang);
  return { ...catalogue, lang, domain: catalogue.domains.find((item) => item.slug === slug) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/domains/[slug]">): Promise<Metadata> {
  const { domain, lang } = await load(params);
  if (!domain) return {};
  return pageMetadata({ title: domain.name, description: domain.summary, path: `/domains/${domain.slug}`, lang });
}

export default async function DomainPage({ params }: PageProps<"/[lang]/domains/[slug]">) {
  const { domain, domains, programmes, articles, lang } = await load(params);
  if (!domain) notFound();
  const text = await getText();
  const ours = programmes.filter((programme) => programme.open && programme.domains.includes(domain.slug));
  const reads = articles.filter((article) => article.domains.includes(domain.slug));
  const others = domains.filter((item) => item.pillar === domain.pillar && item.slug !== domain.slug);

  return (
    <PageFrame>
      <header className="cloth" data-cloth={pillarCloth[domain.pillar]}>
        <div className="wrap py-12 lg:py-20">
          <p className="text-on-ground-soft">
            <Link href={`/domains#${text.pillars[domain.pillar].slug}`} className="link">
              {domain.pillar}
            </Link>
          </p>
          <h1 className="mt-3 max-w-[20ch] text-title-xl">{domain.name}</h1>
          <p className="mt-5 max-w-[38rem] text-lead text-on-ground-soft">{domain.summary}</p>
        </div>
      </header>

      <div className="wrap band space-y-20 lg:space-y-28">
        {ours.length > 0 && (
          <section>
            <h2 className="text-title-l">{text.domains.programmes}</h2>
            <div className="mt-10 space-y-14">
              {ours.map((programme) => (
                <ProgrammeRow key={programme.slug} programme={programme} />
              ))}
            </div>
          </section>
        )}
        {reads.length > 0 && (
          <section>
            <h2 className="text-title-l">{text.domains.articles}</h2>
            <ul className="mt-6 divide-y border-y">
              {reads.map((article) => (
                <li key={article.slug} className="py-6">
                  <ArticleRow article={article} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {!ours.length && !reads.length && (
          <section className="max-w-[38rem]">
            <p className="text-lead">{text.domains.empty}</p>
            <Button asChild look="outline" className="mt-6">
              <Link href="/contribute">{text.contribute.title}</Link>
            </Button>
          </section>
        )}
        <section>
          <h2 className="text-title-s">{text.domains.other}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
            {others.map((item) => (
              <li key={item.slug}>
                <Link href={`/domains/${item.slug}`} className="link">
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <JsonLd
        data={breadcrumbs([
          { name: text.domains.title, url: absoluteUrl(localPath(lang, "/domains")) },
          { name: domain.name, url: absoluteUrl(localPath(lang, `/domains/${domain.slug}`)) },
        ])}
      />
    </PageFrame>
  );
}
