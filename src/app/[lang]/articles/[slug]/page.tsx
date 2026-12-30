import type { Metadata } from "next";
import { Bookmark, Download } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleRow } from "@/components/article-row";
import { JsonLd } from "@/components/json-ld";
import { KindOfKnowledge } from "@/components/kind-of-knowledge";
import { Link } from "@/components/link";
import { ProgrammeRow } from "@/components/programme-row";
import { ReviewNote } from "@/components/review-note";
import { Prose } from "@/components/prose";
import { Media, playerUrl } from "@/components/prose/media";
import { SaveButton } from "@/components/save-button";
import { PageFrame } from "@/components/site/page-frame";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { defaultLang, localPath } from "@/i18n/config";
import { longDate } from "@/lib/format";
import { filesIn, withFiles } from "@/lib/markdown";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { getBody, getCatalogue, type ArticleInfo } from "@/server/catalogue";
import { currentMember } from "@/server/session";
import { site } from "@/site";

/** Built ahead of time as a whole, so there is no empty frame to show first. */
export const instant = false;

export async function generateStaticParams() {
  return (await getCatalogue(defaultLang)).articles.map(({ slug }) => ({ slug }));
}

async function load(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const lang = await currentLang();
  const catalogue = await getCatalogue(lang);
  return { ...catalogue, lang, article: catalogue.articles.find((item) => item.slug === slug) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/articles/[slug]">): Promise<Metadata> {
  const { article, lang } = await load(params);
  if (!article) return {};
  return pageMetadata({
    title: article.name,
    description: article.summary,
    path: `/articles/${article.slug}`,
    lang,
    image: `/share/article/${article.slug}`,
    type: "article",
  });
}

/** The recording or file that the resource is about. */
async function Resource({ article, body }: { article: ArticleInfo; body: string }) {
  const { articles: text } = await getText();
  const shown = filesIn(body);
  const own = article.files.findIndex((name) => !shown.has(name));
  const file = own < 0 ? "" : `/api/media/articles/${article.id}/file/${own}`;
  if (article.kind === "Video" && (article.link || file)) {
    return <Media kind={file ? "video" : playerUrl(article.link) ? "embed" : "video"} url={file || article.link} caption="" title={article.name} />;
  }
  if (article.kind === "Audio" && (article.link || file)) return <Media kind="audio" url={file || article.link} caption="" title={article.name} />;
  if (!file && !article.link) return null;
  return (
    <Button asChild size="large">
      <a href={file || article.link} {...(file ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
        <Download aria-hidden="true" />
        {article.kind === "Download" ? text.download : text.source}
      </a>
    </Button>
  );
}

async function Save({ slug }: { slug: string }) {
  const member = await currentMember();
  return member ? <SaveButton slug={slug} saved={member.saved.includes(slug)} /> : <SaveAsVisitor slug={slug} />;
}

async function SaveAsVisitor({ slug }: { slug: string }) {
  const { saving } = await getText();
  const next = localPath(await currentLang(), `/articles/${slug}`);
  return (
    <Button asChild look="outline" size="small">
      <Link href={`/login?next=${encodeURIComponent(next)}`} rel="nofollow">
        <Bookmark aria-hidden="true" />
        {saving.save}
      </Link>
    </Button>
  );
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/articles/[slug]">) {
  const { article, articles, programmes, contributors, domains, lang } = await load(params);
  if (!article) notFound();
  const text = await getText();
  const words = text.articles;
  const body = await getBody("articles", article.id);
  const people = contributors.filter((person) => article.contributors.includes(person.slug));
  const shares = (other: { domains: string[] }) => other.domains.some((slug) => article.domains.includes(slug));
  const next = articles
    .filter((other) => other.slug !== article.slug)
    .sort((a, b) => Number(shares(b)) - Number(shares(a)) || Number(b.pillar === article.pillar) - Number(a.pillar === article.pillar))
    .slice(0, 3);
  const programme = programmes.find((item) => item.open && shares(item)) ?? programmes.find((item) => item.open && item.pillar === article.pillar);
  const address = absoluteUrl(localPath(lang, `/articles/${article.slug}`));
  const written = article.publishedOn;

  return (
    <PageFrame>
      <article className="wrap pt-10 pb-20 lg:pt-16 lg:pb-32">
        <header className="max-w-[50rem]">
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            {domains
              .filter((domain) => article.domains.includes(domain.slug))
              .map((domain) => (
                <Link key={domain.slug} href={`/domains/${domain.slug}`} className="link text-ink-soft">
                  {domain.name}
                </Link>
              ))}
          </p>
          <h1 className="mt-3 text-title-l">{article.name}</h1>
          <p className="mt-5 max-w-[42rem] text-lead text-ink-soft">{article.summary}</p>
        </header>

        <div className="mt-10 grid gap-x-16 gap-y-10 border-t pt-8 lg:mt-14 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:pt-12">
          <aside className="space-y-7 lg:order-2 lg:max-w-80 lg:justify-self-end">
            <Suspense fallback={<SaveAsVisitor slug={article.slug} />}>
              <Save slug={article.slug} />
            </Suspense>
            <div className="text-note">
              <p>{people.map((person) => person.name).join(", ")}</p>
              {written && (
                <p className="text-ink-soft">
                  <time dateTime={written.slice(0, 10)}>{longDate(written, lang)}</time>
                </p>
              )}
              {article.minutes > 0 && article.kind === "Article" && <p className="text-ink-soft">{words.minutes(article.minutes)}</p>}
            </div>
            {article.knowledge.length > 0 && (
              <div className="text-note">
                <h2 className="text-title-s">{words.rests}</h2>
                <ul className="mt-2 space-y-1.5">
                  {article.knowledge.map((kind) => (
                    <li key={kind}>
                      <KindOfKnowledge kind={kind} className="font-normal" />
                    </li>
                  ))}
                </ul>
                <p className="mt-3">
                  <Link href="/editorial-guidelines" className="link text-ink-soft">
                    {words.whatKinds}
                  </Link>
                </p>
              </div>
            )}
          </aside>
          <div className="space-y-10 lg:order-1">
            <Resource article={article} body={body} />
            <Prose markdown={withFiles(body, article.files, `/api/media/articles/${article.id}/file`)} files={`/api/media/articles/${article.id}/text`} />
            <ReviewNote reviewedBy={article.reviewedBy} aiDraft={article.aiDraft} />
          </div>
        </div>
      </article>

      <section className="border-t bg-paper">
        <div className="wrap band grid gap-x-16 gap-y-16 lg:grid-cols-2">
          <div>
            <h2 className="text-title-l">{words.related}</h2>
            <ul className="mt-6 divide-y border-y">
              {next.map((other) => (
                <li key={other.slug} className="py-6">
                  <ArticleRow article={other} />
                </li>
              ))}
            </ul>
          </div>
          {programme && (
            <div>
              <h2 className="mb-8 text-title-l">{words.programme}</h2>
              <ProgrammeRow programme={programme} narrow />
            </div>
          )}
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.name.slice(0, 110),
          description: article.summary,
          url: address,
          mainEntityOfPage: address,
          image: absoluteUrl(`/share/article/${article.slug}`),
          inLanguage: lang,
          ...(written ? { datePublished: written } : {}),
          dateModified: article.updatedOn,
          author: people.map((person) => ({ "@type": person.slug.startsWith("itvidya") ? "Organization" : "Person", name: person.name, url: absoluteUrl(`/contributors#${person.slug}`) })),
          publisher: { "@type": "EducationalOrganization", "@id": `${site.url}/#organization`, name: site.name },
        }}
      />
      <JsonLd
        data={breadcrumbs([
          { name: words.title, url: absoluteUrl(localPath(lang, "/articles")) },
          { name: article.name, url: address },
        ])}
      />
    </PageFrame>
  );
}
