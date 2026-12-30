import type { Metadata } from "next";
import { after } from "next/server";
import { Suspense } from "react";
import { pillarCloth } from "@/components/cloths";
import { Link } from "@/components/link";
import { ProgrammeRow } from "@/components/programme-row";
import { PageFrame } from "@/components/site/page-frame";
import { Waiting } from "@/components/site/waiting";
import { ClothStrip } from "@/components/strip";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { longDate } from "@/lib/format";
import { noteVisit } from "@/server/accounts";
import { getCatalogue, type ProgrammeInfo } from "@/server/catalogue";
import { isOpen, listEnrolments, progressOf, type Enrolment } from "@/server/enrolments";
import { readJournal } from "@/server/journal";
import { log } from "@/server/log";
import { recommend } from "@/server/recommend";
import { requireMember, type Member } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { nav } = await getText();
  return { title: nav.dashboard, robots: { index: false } };
}

export default function DashboardPage() {
  return (
    <PageFrame>
      <Suspense fallback={<Waiting />}>
        <Dashboard />
      </Suspense>
    </PageFrame>
  );
}

async function Dashboard() {
  const lang = await currentLang();
  const member = await requireMember(lang, localPath(lang, "/dashboard"));
  const [catalogue, enrolments, text] = await Promise.all([getCatalogue(lang), listEnrolments(member.id), getText()]);
  after(() => noteVisit(member).catch((error) => log.error("learning.note", error)));

  const { dashboard, programme: words } = text;
  const mine = enrolments.flatMap((enrolment) => {
    const programme = catalogue.programmes.find((item) => item.slug === enrolment.programme);
    return programme ? [{ programme, enrolment, progress: progressOf(enrolment, programme) }] : [];
  });
  const active = mine.filter(({ enrolment, progress }) => isOpen(enrolment) && progress.next !== undefined);
  const completed = mine.filter(({ enrolment, progress }) => isOpen(enrolment) && progress.next === undefined);
  const waiting = mine.filter(({ enrolment }) => enrolment.status === "Awaiting payment");
  const [first, ...others] = active;
  const all = [...active, ...completed];
  const total = all.reduce((sum, { progress }) => sum + progress.total, 0);
  const done = all.reduce((sum, { progress }) => sum + progress.done.size, 0);
  const suggestions = recommend(catalogue.programmes, {
    taken: new Set(all.map(({ programme }) => programme.slug)),
    interests: member.interests,
    limit: all.length ? 2 : 3,
  });
  const today = first && first.programme.days[first.progress.next! - 1];

  return (
    <div className="wrap space-y-20 pt-10 pb-20 lg:space-y-28 lg:pt-16 lg:pb-32">
      <div>
        <h1 className="text-title-l">{dashboard.title(member.name.split(/\s+/)[0])}</h1>
        {total > 0 && <p className="mt-3 text-lead text-ink-soft">{dashboard.overall(Math.round((done / total) * 100))}</p>}

        {first && today ? (
          <section className="cloth mt-10" data-cloth={pillarCloth[first.programme.pillar]}>
            <div className="p-6 sm:p-9 lg:p-12">
              <p className="text-on-ground-soft">
                <Link href={`/learn/${first.programme.slug}`} className="link">
                  {first.programme.name}
                </Link>
                , {words.dayOf(today.day, first.progress.total)}
              </p>
              <h2 className="mt-2 max-w-[24ch] text-title-l">{today.name}</h2>
              <ClothStrip
                days={first.progress.total}
                cloth={pillarCloth[first.programme.pillar]}
                done={first.progress.done}
                current={first.progress.next}
                label={dashboard.progress(first.progress.done.size, first.progress.total)}
                className="mt-7 -mx-2 bg-transparent bg-none"
              />
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Button asChild look="on-cloth" size="large">
                  <Link href={`/learn/${first.programme.slug}/${today.day}`}>{first.progress.done.size ? dashboard.continue : dashboard.begin}</Link>
                </Button>
                <p>{dashboard.progress(first.progress.done.size, first.progress.total)}</p>
              </div>
            </div>
          </section>
        ) : (
          <section className="mt-10 max-w-[42rem] border bg-paper p-6 sm:p-9">
            <h2 className="text-title-m">{completed.length ? dashboard.allDone.title : dashboard.empty.title}</h2>
            <p className="mt-2 text-lead">{completed.length ? dashboard.allDone.body : dashboard.empty.body}</p>
            <Button asChild className="mt-6">
              <Link href="/explore">{text.cta.explore}</Link>
            </Button>
          </section>
        )}
      </div>

      {(others.length > 0 || waiting.length > 0) && (
        <section>
          <h2 className="text-title-l">{dashboard.enrolled}</h2>
          <ul className="mt-8 space-y-10">
            {others.map((item) => (
              <li key={item.programme.slug}>
                <MyProgramme {...item} />
              </li>
            ))}
            {waiting.map(({ programme }) => (
              <li key={programme.slug} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-y py-5">
                <div>
                  <h3 className="text-title-s">{programme.name}</h3>
                  <p className="text-ink-soft">{dashboard.waiting}</p>
                </div>
                <Button asChild look="outline">
                  <Link href={`/checkout/${programme.slug}`}>{words.finishPayment}</Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {completed.length > 0 && (
        <section>
          <h2 className="text-title-l">{dashboard.completed}</h2>
          <ul className="mt-8 space-y-10">
            {completed.map((item) => (
              <li key={item.programme.slug}>
                <MyProgramme {...item} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-x-16 gap-y-16 lg:grid-cols-2">
        <Suspense>
          <FromJournal member={member} />
        </Suspense>
        <section>
          <h2 className="text-title-m">{dashboard.saved}</h2>
          <Saved member={member} />
        </section>
      </div>

      {suggestions.length > 0 && (
        <section>
          <h2 className="text-title-l">{dashboard.recommended}</h2>
          <div className="mt-10 space-y-14">
            {suggestions.map((programme) => (
              <ProgrammeRow key={programme.slug} programme={programme} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** A programme the learner has: its cloth, with the knots that are tied so far. */
async function MyProgramme({ programme, enrolment, progress }: { programme: ProgrammeInfo; enrolment: Enrolment; progress: ReturnType<typeof progressOf> }) {
  const { dashboard, programme: words } = await getText();
  const lang = await currentLang();
  const next = progress.next && programme.days[progress.next - 1];
  return (
    <article className="group relative">
      <ClothStrip
        days={progress.total}
        cloth={pillarCloth[programme.pillar]}
        done={progress.done}
        current={progress.next}
        label={dashboard.progress(progress.done.size, progress.total)}
      />
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
        <h3 className="text-title-m">
          <Link href={next ? `/learn/${programme.slug}/${next.day}` : `/learn/${programme.slug}`} className="after:absolute after:inset-0 group-hover:text-indigo">
            {programme.name}
          </Link>
        </h3>
        <p className="text-ink-soft">
          {next
            ? `${words.day(next.day)}: ${next.name}`
            : enrolment.completedOn
              ? dashboard.completedOn(longDate(enrolment.completedOn, lang))
              : dashboard.progress(progress.done.size, progress.total)}
        </p>
      </div>
    </article>
  );
}

/** The last things written. Entries are unlocked here, on the server, for their owner only. */
async function FromJournal({ member }: { member: Member }) {
  const { dashboard } = await getText();
  const entries = (await readJournal(member.id)).slice(0, 2);
  return (
    <section>
      <h2 className="text-title-m">{dashboard.journal}</h2>
      {entries.length ? (
        <>
          <ul className="mt-5 divide-y border-y">
            {entries.map((entry) => (
              <li key={entry.id} className="py-4">
                <p className="text-note text-ink-soft">
                  {entry.dayName}, {entry.programmeName}
                </p>
                <p className="mt-1 line-clamp-3 whitespace-pre-line">{entry.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            <Link href="/journal" className="link font-semibold text-indigo">
              {dashboard.journalAll}
            </Link>
          </p>
        </>
      ) : (
        <p className="mt-3 text-ink-soft">{dashboard.journalEmpty}</p>
      )}
    </section>
  );
}

async function Saved({ member }: { member: Member }) {
  const { dashboard, footer } = await getText();
  const { articles } = await getCatalogue(await currentLang());
  const saved = member.saved.flatMap((slug) => articles.find((article) => article.slug === slug) ?? []);
  if (!saved.length) {
    return (
      <p className="mt-3 text-ink-soft">
        {dashboard.savedEmpty}{" "}
        <Link href="/articles" className="link text-indigo">
          {footer.articles}
        </Link>
      </p>
    );
  }
  return (
    <ul className="mt-5 divide-y border-y">
      {saved.slice(0, 8).map((article) => (
        <li key={article.slug} className="py-3">
          <Link href={`/articles/${article.slug}`} className="font-heading text-title-s hover:text-indigo hover:underline">
            {article.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
