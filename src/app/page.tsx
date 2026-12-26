import Link from "next/link";
import { brand, type Level } from "@/brand/brand";
import { Descent } from "@/components/descent";
import { Figure } from "@/components/figure";
import { PageFrame } from "@/components/page-frame";
import { levels } from "@/content/levels";
import { home, site } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: site.title, description: site.description, path: "/", absoluteTitle: true });

export default function HomePage() {
  return (
    <PageFrame>
      <Descent turnSeconds={brand.motion.turnSeconds}>
        <section className="screen" data-level={0} data-step={0}>
          <Figure />
          <div className="screen-text">
            <h1 className="headline">
              <span lang="hi">
                {home.headlineHindi.map((line) => (
                  <span key={line} className="headline-line">
                    {line}{" "}
                  </span>
                ))}
              </span>
              <span className="headline-english">{home.headline}</span>
            </h1>
            <p className="invitation">{home.invitation}</p>
            <Link href={`/${levels[0].slug}`} className="go">
              {home.begin}
            </Link>
          </div>
        </section>

        {levels.map((level, i) => {
          const last = i === levels.length - 1;
          return (
            <section
              key={level.slug}
              className="screen"
              data-level={(i + 1) as Level}
              data-step={i + 1}
              aria-labelledby={`${level.slug}-word`}
            >
              <Figure />
              <div className="screen-text">
                <h2 id={`${level.slug}-word`} className="word">
                  {level.word} <span lang="hi">{level.pair}</span>
                </h2>
                <p className="question">{level.question}</p>
                <p className="question-hindi" lang="hi">
                  {level.questionHindi}
                </p>
                <Link href={`/${level.slug}`} className="go" aria-label={`${home.stay}: ${level.word}`}>
                  {home.stay}
                </Link>
              </div>
              {last && (
                <div className="together">
                  <p>{home.together}</p>
                  <Link href={home.circle.href} className="go">
                    {home.circle.label}
                  </Link>
                </div>
              )}
            </section>
          );
        })}
      </Descent>
    </PageFrame>
  );
}
