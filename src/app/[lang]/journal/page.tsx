import type { Metadata } from "next";
import { Suspense } from "react";
import { JournalEntry } from "@/components/account/journal-entry";
import { Link } from "@/components/link";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { Waiting } from "@/components/site/waiting";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { longDate } from "@/lib/format";
import { getCatalogue } from "@/server/catalogue";
import { isOpen, listEnrolments } from "@/server/enrolments";
import { readJournal, type JournalEntry as Entry } from "@/server/journal";
import { requireMember } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { journal } = await getText();
  return { title: journal.title, robots: { index: false } };
}

export default async function JournalPage() {
  const { journal } = await getText();
  return (
    <PageFrame>
      <PageHeading title={journal.title} lead={journal.lead} />
      <Suspense fallback={<Waiting />}>
        <Entries />
      </Suspense>
    </PageFrame>
  );
}

async function Entries() {
  const lang = await currentLang();
  const member = await requireMember(lang, localPath(lang, "/journal"));
  const [entries, enrolments, { programmes }, { journal, cta }] = await Promise.all([
    readJournal(member.id),
    listEnrolments(member.id),
    getCatalogue(lang),
    getText(),
  ]);

  if (!entries.length) {
    return (
      <div className="wrap max-w-none pb-24">
        <div className="max-w-[42rem] border bg-paper p-6 sm:p-9">
          <p className="text-lead">{journal.empty}</p>
          <Button asChild className="mt-6">
            <Link href="/explore">{cta.explore}</Link>
          </Button>
        </div>
      </div>
    );
  }

  // One group for each programme, the one written in last first.
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) groups.set(entry.programme, [...(groups.get(entry.programme) ?? []), entry]);
  const openTo = new Set(enrolments.filter(isOpen).map((enrolment) => enrolment.programme));

  return (
    <div className="wrap space-y-16 pb-20 lg:pb-32">
      {[...groups].map(([slug, list]) => {
        const programme = programmes.find((item) => item.slug === slug);
        const dayOf = (entry: Entry) => programme?.days.find((day) => day.slug === entry.day);
        return (
          <section key={slug} className="grid gap-x-12 gap-y-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
            <h2 className="text-title-m lg:pt-6">{programme?.name ?? list[0].programmeName}</h2>
            <div className="divide-y border-y">
              {[...list]
                .sort((a, b) => (dayOf(a)?.day ?? 999) - (dayOf(b)?.day ?? 999))
                .map((entry) => {
                  const day = dayOf(entry);
                  const written = longDate(entry.createdAt, lang);
                  const edited = longDate(entry.updatedAt, lang);
                  return (
                    <JournalEntry
                      key={entry.id}
                      id={entry.id}
                      programme={entry.programme}
                      day={entry.day}
                      dayName={day?.name ?? entry.dayName}
                      href={day && openTo.has(slug) ? localPath(lang, `/learn/${slug}/${day.day}`) : undefined}
                      dates={edited === written ? written : `${written}. ${journal.edited(edited)}`}
                      text={entry.text}
                    />
                  );
                })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
