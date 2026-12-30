import { KindOfKnowledge } from "@/components/kind-of-knowledge";
import { Link } from "@/components/link";
import { getText } from "@/i18n";
import type { ArticleInfo } from "@/server/catalogue";

export async function ArticleRow({ article, heading: Heading = "h3" }: { article: ArticleInfo; heading?: "h2" | "h3" }) {
  const { articles: text } = await getText();
  return (
    <article className="group relative">
      <Heading className="text-title-s">
        <Link href={`/articles/${article.slug}`} className="after:absolute after:inset-0 group-hover:text-indigo">
          {article.name}
        </Link>
      </Heading>
      <p className="mt-1.5 max-w-[40rem]">{article.summary}</p>
      <p className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-note text-ink-soft">
        {article.kind === "Article" ? article.minutes > 0 && <span>{text.minutes(article.minutes)}</span> : <span>{text.kinds[article.kind]}</span>}
        {article.knowledge.map((kind) => (
          <KindOfKnowledge key={kind} kind={kind} className="font-normal" />
        ))}
      </p>
    </article>
  );
}
