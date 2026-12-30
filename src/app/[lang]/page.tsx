import type { Metadata } from "next";
import { KindOfKnowledge } from "@/components/kind-of-knowledge";
import { pillarCloth } from "@/components/cloths";
import { Flower } from "@/components/home/flower";
import { NewsletterForm } from "@/components/home/newsletter-form";
import { Knots } from "@/components/knots";
import { Link } from "@/components/link";
import { HangingCloth, ProgrammeFacts } from "@/components/programme-cloth";
import { PageFrame } from "@/components/site/page-frame";
import { Button } from "@/components/ui/button";
import { KNOWLEDGE_KINDS, PILLARS } from "@/data/lists";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { getCatalogue } from "@/server/catalogue";
import { site } from "@/site";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getText();
  return pageMetadata({ title: site.title, description: text.site.description, path: "/", lang: await currentLang(), absoluteTitle: true });
}

export default async function HomePage() {
  const text = await getText();
  const lang = await currentLang();
  const { home } = text;
  const { programmes, domains } = await getCatalogue(lang);
  const open = programmes.filter((programme) => programme.open);
  const featured = open.filter((programme) => programme.kind === "Programme" && programme.featured).slice(0, 5);
  const challenges = open.filter((programme) => programme.kind === "Challenge").slice(0, 3);
  const flower = open.find((programme) => programme.days.length === 7) ?? open[0];

  return (
    <PageFrame>
      {/* 1. What this is */}
      <section className="cloth relative overflow-hidden" data-cloth="indigo">
        <div className="wrap grid items-center gap-x-10 gap-y-12 py-14 lg:min-h-[min(46rem,calc(100svh-5.75rem))] lg:grid-cols-[1.2fr_1fr] lg:py-16">
          <div>
            <h1 className="max-w-[13ch] text-title-xl">{home.title}</h1>
            <p className="mt-6 max-w-[27rem] text-lead text-on-ground-soft">{home.lead}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild look="on-cloth" size="large">
                <Link href="/explore">{text.cta.explore}</Link>
              </Button>
              <Button asChild look="outline-on-cloth" size="large" className="if-visitor">
                <Link href="/register">{text.cta.start}</Link>
              </Button>
              <Button asChild look="outline-on-cloth" size="large" className="if-member">
                <Link href="/dashboard">{text.nav.dashboard}</Link>
              </Button>
            </div>
          </div>
          {flower && (
            <Flower
              days={flower.days.map((day) => ({ name: day.name, label: text.programme.day(day.day), objective: day.objective }))}
              caption={home.clothCaption}
              programme={{ href: localPath(lang, `/programmes/${flower.slug}`), label: home.clothLink }}
            />
          )}
        </div>
      </section>

      {/* 2. Why inner technology matters */}
      <section className="wrap band grid gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <h2 className="max-w-[19ch] text-title-l">{home.why.title}</h2>
        <div className="max-w-[36rem] space-y-5 text-lead lg:pt-1.5">
          {home.why.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p>
            <Link href="/articles/what-we-mean-by-inner-technology" className="link text-indigo">
              {home.why.link}
            </Link>
          </p>
        </div>
      </section>

      {/* 3. The three pillars, each with its own dye */}
      <section className="wrap pb-20 lg:pb-32">
        <div className="max-w-[38rem]">
          <h2 className="text-title-l">{home.pillars.title}</h2>
          <p className="mt-4 text-lead text-ink-soft">{home.pillars.lead}</p>
        </div>
        <ul className="mt-10 space-y-5 lg:mt-14">
          {PILLARS.map((pillar) => {
            const words = text.pillars[pillar];
            return (
              <li key={pillar} className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="cloth flex flex-col justify-between gap-8 p-6 lg:min-h-60 lg:p-8" data-cloth={pillarCloth[pillar]}>
                  <p className="font-heading text-title-m">{words.question}</p>
                  <h3 className="text-title-s">{pillar}</h3>
                </div>
                <div className="border border-t-0 bg-paper p-6 lg:border-t lg:border-l-0 lg:p-8">
                  <p className="max-w-[34rem] text-lead">{words.summary}</p>
                  <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5">
                    {domains
                      .filter((domain) => domain.pillar === pillar)
                      .map((domain) => (
                        <li key={domain.slug}>
                          <Link href={`/domains/${domain.slug}`} className="link inline-block py-0.5">
                            {domain.name}
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 4. The programmes, hanging on a line */}
      <section className="overflow-hidden bg-cotton-deep pt-16 pb-16 lg:pt-28 lg:pb-24">
        <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="max-w-[38rem]">
            <h2 className="text-title-l">{home.programmes.title}</h2>
            <p className="mt-4 text-lead text-ink-soft">{home.programmes.lead}</p>
          </div>
        </div>
        <div className="mt-10 border-t-2 border-ink lg:mt-14">
          <ul className="wrap flex snap-x scroll-px-(--gutter) items-start gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible">
            {featured.map((programme) => (
              <li key={programme.slug} className="w-60 shrink-0 snap-start lg:w-auto">
                <HangingCloth programme={programme} />
              </li>
            ))}
          </ul>
        </div>
        <div className="wrap mt-8">
          <Button asChild look="outline">
            <Link href="/explore">{home.programmes.all}</Link>
          </Button>
        </div>
      </section>

      {/* 5. How a day works */}
      <section className="wrap band grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div>
          <h2 className="text-title-l">{home.how.title}</h2>
          <p className="mt-4 text-lead text-ink-soft">{home.how.lead}</p>
        </div>
        <div className="border bg-paper px-6 py-2 sm:px-9 sm:py-4">
          <ol className="divide-y">
            {home.how.steps.map((step) => (
              <li key={step.name} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[9rem_1fr]">
                <h3 className="text-title-s">{step.name}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <p className="border-t py-5 text-ink-soft">{home.how.end}</p>
        </div>
      </section>

      {/* 6. Knowledge and research */}
      <section className="border-y bg-paper">
        <div className="wrap band">
          <div className="max-w-[42rem]">
            <h2 className="text-title-l">{home.knowledge.title}</h2>
            <p className="mt-4 text-lead text-ink-soft">{home.knowledge.lead}</p>
          </div>
          <ul className="mt-12 grid gap-x-14 gap-y-10 sm:grid-cols-2">
            {KNOWLEDGE_KINDS.map((kind) => (
              <li key={kind} className="border-t pt-5">
                <h3 className="font-text tracking-normal">
                  <KindOfKnowledge kind={kind} />
                </h3>
                <p className="mt-3 max-w-[32rem] font-heading text-title-s">{text.knowledge[kind].example}</p>
                <p className="mt-3 text-note text-ink-soft">{text.knowledge[kind].summary}</p>
              </li>
            ))}
          </ul>
          <p className="mt-12">
            <Link href="/editorial-guidelines" className="link text-indigo">
              {home.knowledge.link}
            </Link>
          </p>
        </div>
      </section>

      {/* 7. Contributors */}
      <section className="wrap band grid gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <h2 className="max-w-[18ch] text-title-l">{home.contribute.title}</h2>
        <div className="max-w-[36rem]">
          <p className="text-lead">{home.contribute.body}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild look="outline">
              <Link href="/contribute">{home.contribute.contribute}</Link>
            </Button>
            <Button asChild look="outline">
              <Link href="/facilitate">{home.contribute.facilitate}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 8. Join */}
      <section className="cloth" data-cloth="night">
        <div className="wrap band grid items-center gap-x-14 gap-y-12 lg:grid-cols-2">
          <div>
            <h2 className="text-title-l">{home.community.title}</h2>
            <p className="mt-4 max-w-[34rem] text-lead text-on-ground-soft">{home.community.body}</p>
            <div className="mt-8">
              <Button asChild look="on-cloth" size="large" className="if-visitor">
                <Link href="/register">{text.cta.start}</Link>
              </Button>
              <Button asChild look="on-cloth" size="large" className="if-member">
                <Link href="/dashboard">{text.nav.dashboard}</Link>
              </Button>
            </div>
          </div>
          <div>
            <h3 className="text-title-s">{home.community.free}</h3>
            <ul className="mt-4 space-y-3">
              {challenges.map((challenge) => (
                <li key={challenge.slug}>
                  <Link
                    href={`/programmes/${challenge.slug}`}
                    data-cloth={pillarCloth[challenge.pillar]}
                    className={cn("cloth flex items-center gap-5 p-4 transition-[padding] duration-300 hover:pl-6 focus-visible:pl-6")}
                  >
                    <span className="w-16 shrink-0">
                      <Knots days={challenge.days.length} />
                    </span>
                    <span>
                      <span className="block font-heading text-title-s">{challenge.name}</span>
                      <ProgrammeFacts programme={challenge} className="text-note text-on-ground-soft" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 9. Newsletter */}
      <section className="wrap band grid gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h2 className="text-title-l">{home.newsletter.title}</h2>
          <p className="mt-4 max-w-[30rem] text-lead text-ink-soft">{home.newsletter.body}</p>
        </div>
        <NewsletterForm source="Home page" />
      </section>
    </PageFrame>
  );
}
