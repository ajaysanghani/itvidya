import type { Metadata } from "next";
import { ArticleRow } from "@/components/article-row";
import { Filtered } from "@/components/filtered";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { PILLARS } from "@/data/lists";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import { getCatalogue } from "@/server/catalogue";

export async function generateMetadata(): Promise<Metadata> {
  const { articles } = await getText();
  return pageMetadata({ title: articles.title, description: articles.lead, path: "/articles", lang: await currentLang() });
}

export default async function ArticlesPage() {
  const { articles: text, explore, pillars } = await getText();
  const { articles } = await getCatalogue(await currentLang());
  // The chosen ones first, then the rest as they are.
  const list = [...articles.filter((article) => article.featured), ...articles.filter((article) => !article.featured)];

  return (
    <PageFrame>
      <PageHeading title={text.title} lead={text.lead} />
      <section className="wrap pb-20 lg:pb-32">
        <Filtered
          label={explore.filter}
          filters={[{ id: "all", label: explore.all }, ...PILLARS.map((pillar) => ({ id: pillars[pillar].slug, label: pillar }))]}
          empty={text.none}
          className="mt-10 grid gap-x-14 border-t lg:grid-cols-2 [&>li]:border-b [&>li]:py-7"
          items={list.map((article) => ({
            id: article.slug,
            tags: [pillars[article.pillar].slug],
            node: <ArticleRow article={article} heading="h2" />,
          }))}
        />
      </section>
    </PageFrame>
  );
}
