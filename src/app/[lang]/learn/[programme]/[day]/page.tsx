import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { shapeAt } from "@/brand/knots";
import { pillarCloth } from "@/components/cloths";
import { CompleteDay } from "@/components/lesson/complete-day";
import { JournalBox } from "@/components/lesson/journal-box";
import { LessonText } from "@/components/lesson/lesson-text";
import { Schedule } from "@/components/lesson/schedule";
import { Link } from "@/components/link";
import { PageFrame } from "@/components/site/page-frame";
import { Waiting } from "@/components/site/waiting";
import { ClothStrip } from "@/components/strip";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { noteVisit } from "@/server/accounts";
import { findProgramme, getBody } from "@/server/catalogue";
import { findEnrolment, isOpen, noteDay, progressOf } from "@/server/enrolments";
import { readEntry } from "@/server/journal";
import { log } from "@/server/log";
import { requireMember } from "@/server/session";

type Props = PageProps<"/[lang]/learn/[programme]/[day]">;

export async function generateMetadata(): Promise<Metadata> {
  const { nav } = await getText();
  return { title: nav.dashboard, robots: { index: false } };
}

export default function LessonPage({ params }: Props) {
  return (
    <PageFrame>
      <Suspense fallback={<Waiting />}>
        <Lesson params={params} />
      </Suspense>
    </PageFrame>
  );
}

async function Lesson({ params }: Pick<Props, "params">) {
  const { programme: slug, day: number } = await params;
  const lang = await currentLang();
  const member = await requireMember(lang, localPath(lang, `/learn/${slug}/${number}`));
  const programme = await findProgramme(lang, slug);
  const day = programme?.days.find((item) => String(item.day) === number);
  if (!programme || !day) notFound();
  const enrolment = await findEnrolment(member.id, slug);
  if (!enrolment || !isOpen(enrolment)) redirect(localPath(lang, `/programmes/${slug}`));

  const [body, entry] = await Promise.all([getBody("modules", day.id), readEntry(member.id, { programme: slug, day: day.slug })]);
  after(async () => {
    try {
      await noteDay(enrolment, day.slug);
      await noteVisit(member);
    } catch (error) {
      log.error("learning.note", error);
    }
  });

  const text = await getText();
  const { learn, programme: words } = text;
  const progress = progressOf(enrolment, programme);
  const at = (n: number) => localPath(lang, `/learn/${slug}/${n}`);
  const following = programme.days[day.day];
  const previous = programme.days[day.day - 2];
  // After the last day, go to whatever is still open, or to the end of the programme.
  const open = progress.next !== undefined && progress.next !== day.day ? programme.days[progress.next - 1] : undefined;
  const next = following ?? open;

  return (
    <>
      <header className="cloth" data-cloth={pillarCloth[programme.pillar]}>
        <div className="wrap pt-8 pb-6 lg:pt-12 lg:pb-8">
          <p className="text-on-ground-soft">
            <Link href={`/learn/${slug}`} className="link">
              {programme.name}
            </Link>
            , {words.dayOf(day.day, progress.total)}
          </p>
          <h1 className="mt-2 max-w-[24ch] text-title-l">{day.name}</h1>
          <p className="mt-3 text-on-ground-soft">{words.minutes(day.minutes)}</p>
          <nav className="mt-6 -mx-2" aria-label={learn.allDays}>
            <ClothStrip
              days={progress.total}
              cloth={pillarCloth[programme.pillar]}
              done={progress.done}
              current={progress.next}
              className="bg-transparent bg-none"
              links={programme.days.map((item) => ({
                href: at(item.day),
                label: `${words.day(item.day)}: ${item.name}${progress.done.has(item.day) ? `, ${learn.done.toLowerCase()}` : ""}`,
                here: item.day === day.day,
              }))}
            />
          </nav>
        </div>
      </header>

      <div className="wrap grid gap-x-16 gap-y-14 pt-12 pb-20 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:pt-20 lg:pb-32">
        <div className="space-y-14 lg:space-y-20">
          <LessonText
            day={day}
            markdown={body}
            journal={<JournalBox key={day.slug} programme={slug} day={day.slug} text={entry?.text ?? ""} />}
          />
          <CompleteDay
            key={`${day.slug}-knot`}
            programme={slug}
            day={day.slug}
            done={progress.done.has(day.day)}
            cloth={pillarCloth[programme.pillar]}
            shape={shapeAt(day.day - 1, progress.total)}
            next={next ? { href: at(next.day), label: learn.goOn(next.day, next.name) } : { href: localPath(lang, `/learn/${slug}`), label: learn.toEnd }}
          />
          <nav className="flex flex-wrap justify-between gap-4 border-t pt-6">
            {previous ? (
              <Link href={`/learn/${slug}/${previous.day}`} rel="prev" className="link">
                {learn.previous}
              </Link>
            ) : (
              <span />
            )}
            {following && (
              <Link href={`/learn/${slug}/${following.day}`} rel="next" className="link">
                {learn.next}
              </Link>
            )}
          </nav>
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-8 max-w-80 lg:ml-auto">
            <h2 className="text-title-s">{learn.schedule}</h2>
            <p className="mt-1 mb-4 text-note text-ink-soft">{learn.scheduleNote}</p>
            <div className="max-h-[calc(100dvh-14rem)] overflow-y-auto">
              <Schedule programme={programme} enrolment={enrolment} here={day.day} compact />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
