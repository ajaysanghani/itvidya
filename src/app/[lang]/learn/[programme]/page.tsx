import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { pillarCloth } from "@/components/cloths";
import { Knots } from "@/components/knots";
import { Schedule } from "@/components/lesson/schedule";
import { Link } from "@/components/link";
import { PageFrame } from "@/components/site/page-frame";
import { Waiting } from "@/components/site/waiting";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { longDate } from "@/lib/format";
import { findProgramme } from "@/server/catalogue";
import { findEnrolment, isOpen, progressOf } from "@/server/enrolments";
import { requireMember } from "@/server/session";

type Props = PageProps<"/[lang]/learn/[programme]">;

export async function generateMetadata(): Promise<Metadata> {
  const { nav } = await getText();
  return { title: nav.dashboard, robots: { index: false } };
}

export default function LearnPage({ params }: Props) {
  return (
    <PageFrame>
      <Suspense fallback={<Waiting />}>
        <Overview params={params} />
      </Suspense>
    </PageFrame>
  );
}

/** One programme from the inside: how far you are, and every day. */
async function Overview({ params }: Pick<Props, "params">) {
  const { programme: slug } = await params;
  const lang = await currentLang();
  const member = await requireMember(lang, localPath(lang, `/learn/${slug}`));
  const programme = await findProgramme(lang, slug);
  if (!programme) notFound();
  const enrolment = await findEnrolment(member.id, slug);
  if (!enrolment || !isOpen(enrolment)) redirect(localPath(lang, `/programmes/${slug}`));

  const { learn, dashboard, programme: words } = await getText();
  const progress = progressOf(enrolment, programme);
  const finished = progress.next === undefined;

  return (
    <>
      <header className="cloth" data-cloth={pillarCloth[programme.pillar]}>
        <div className="wrap grid items-center gap-x-14 gap-y-10 py-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:py-20">
          <div>
            <h1 className="text-title-xl">{finished ? learn.finished.title : programme.name}</h1>
            <p className="mt-5 max-w-[34rem] text-lead text-on-ground-soft">{finished ? learn.finished.body : programme.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {progress.next ? (
                <Button asChild look="on-cloth" size="large">
                  <Link href={`/learn/${slug}/${progress.next}`}>{progress.done.size ? words.continue : dashboard.begin}</Link>
                </Button>
              ) : (
                <>
                  <Button asChild look="on-cloth" size="large">
                    <Link href="/journal">{learn.finished.journal}</Link>
                  </Button>
                  <Button asChild look="outline-on-cloth" size="large">
                    <Link href="/explore">{learn.finished.explore}</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
          <div className="mx-auto w-full max-w-52 sm:max-w-60 lg:max-w-80">
            <Knots
              days={progress.total}
              done={progress.done}
              current={progress.next}
              label={dashboard.progress(progress.done.size, progress.total)}
              tie={finished}
            />
          </div>
        </div>
      </header>
      <div className="wrap py-14 lg:py-24">
        <div className="max-w-[50rem]">
          <h2 className="text-title-l">{words.curriculum}</h2>
          <p className="mt-3 mb-8 text-ink-soft">
            {dashboard.progress(progress.done.size, progress.total)}
            {finished && enrolment.completedOn ? `. ${dashboard.completedOn(longDate(enrolment.completedOn, lang))}.` : `. ${learn.scheduleNote}`}
          </p>
          <Schedule programme={programme} enrolment={enrolment} />
        </div>
      </div>
    </>
  );
}
