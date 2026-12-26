import type { Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { levelColors, type Level } from "@/brand/brand";
import { Figure } from "@/components/figure";
import { PageFrame } from "@/components/page-frame";
import { Text } from "@/components/text";
import { levels } from "@/content/levels";
import { levelPage } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return levels.map(({ slug }) => ({ level: slug }));
}

function find(slug: string) {
  const index = levels.findIndex((l) => l.slug === slug);
  if (index < 0) notFound();
  return { content: levels[index], next: levels[index + 1], number: (index + 1) as Level };
}

export async function generateMetadata({ params }: PageProps<"/[level]">) {
  const { content } = find((await params).level);
  return pageMetadata({ title: content.word, description: content.question, path: `/${content.slug}`, ownImage: true });
}

export async function generateViewport({ params }: PageProps<"/[level]">): Promise<Viewport> {
  return { themeColor: levelColors(find((await params).level).number).background };
}

export default async function LevelPage({ params }: PageProps<"/[level]">) {
  const { content, next, number } = find((await params).level);
  const parts = [
    { heading: levelPage.notice, text: content.notice },
    { heading: levelPage.sevenDays, text: content.sevenDays },
    { heading: levelPage.askSomeone, text: content.askSomeone },
    { heading: levelPage.grows, text: content.grows },
  ];

  return (
    <PageFrame level={number}>
      <article className="inquiry">
        <Figure ring={number} />
        <div className="inquiry-text">
          <h1 className="word">
            {content.word} <span lang="hi">{content.pair}</span>
          </h1>
          <p className="question">{content.question}</p>
          <p className="question-hindi" lang="hi">
            {content.questionHindi}
          </p>

          {parts.map((part) => (
            <section key={part.heading} className="part">
              <h2>{part.heading}</h2>
              <p>
                <Text>{part.text}</Text>
              </p>
            </section>
          ))}

          {content.sourcePassage && (
            <figure className="passage">
              <blockquote lang="hi">{content.sourcePassage.text}</blockquote>
              <figcaption>
                <Text>{`${content.sourcePassage.book}, ${content.sourcePassage.page}`}</Text>
              </figcaption>
            </figure>
          )}

          {content.longRead && (
            <section className="long-read">
              <h2>
                <Text>{content.longRead.title}</Text>
              </h2>
              <p className="long-read-author">{content.longRead.author}</p>
              {content.longRead.paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  <Text>{paragraph}</Text>
                </p>
              ))}
            </section>
          )}

          <p className="inward">
            {next ? (
              <Link href={`/${next.slug}`}>
                {levelPage.next} {next.word}
              </Link>
            ) : (
              <Link href={levelPage.last.href}>{levelPage.last.label}</Link>
            )}
          </p>
          <p className="care">{levelPage.care}</p>
        </div>
      </article>
    </PageFrame>
  );
}
