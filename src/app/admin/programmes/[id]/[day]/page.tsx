import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Act } from "@/components/admin/act";
import { DayForm } from "@/components/admin/content-forms";
import { Files } from "@/components/admin/files";
import { adminPage, Heading, Section, Status } from "@/components/admin/frame";
import { EditInNotion, LockedText } from "@/components/admin/notion";
import { LessonText } from "@/components/lesson/lesson-text";
import { Button } from "@/components/ui/button";
import { joinLesson } from "@/lib/lesson";
import { removeDraft, setDayPublished } from "@/server/actions/admin";
import { FILE_PLACES, getDay, listDays } from "@/server/admin/content";

export const metadata: Metadata = { title: "Day" };

export default adminPage<PageProps<"/admin/programmes/[id]/[day]">>(async ({ params }) => {
  const { id, day } = await params;
  const details = await getDay(id, day);
  if (!details) notFound();
  const { row, programme, lesson, locked, place, count } = details;
  const days = await listDays(programme.id);
  const [before, after] = [days[place - 2], days[place]];
  const files = row.materials.map((file) => file.name);
  const published = row.status === "Published";
  const back = `/admin/programmes/${programme.id}`;

  return (
    <>
      <Heading
        title={row.name}
        back={{ href: back, label: programme.name }}
        note={
          <>
            <Status>{row.status ?? "Draft"}</Status>
            <span>
              Day {place} of {count}
            </span>
            <EditInNotion link={row.link} />
          </>
        }
      >
        {!published && (
          <Act
            look="quiet"
            className="text-madder hover:bg-madder-wash"
            action={removeDraft.bind(null, "modules", row.id)}
            done="The draft is deleted."
            next={back}
            confirm={{ title: `Delete ${row.name}?`, body: "The day goes to the trash in Notion, where it can be restored for 30 days.", yes: "Delete" }}
          >
            Delete
          </Act>
        )}
        <Button asChild look="outline">
          <Link href={`${back}/${row.id}/preview`}>See the whole day</Link>
        </Button>
        <Act look={published ? "outline" : "main"} action={setDayPublished.bind(null, row.id, !published)} done={published ? "The day is a draft again." : "The day is published."}>
          {published ? "Unpublish" : "Publish"}
        </Act>
      </Heading>

      {locked && (
        <LockedText link={row.link}>
          <LessonText day={{ id: row.id, objective: "", materials: files }} markdown={joinLesson(lesson)} />
        </LockedText>
      )}
      <DayForm
        key={row.updatedAt}
        id={row.id}
        files={files}
        locked={locked}
        values={{ ...lesson, name: row.name, minutes: row.minutes === null ? "" : String(row.minutes), objective: row.objective }}
      />

      <div className="mt-12">
        <Section title="Files" note="Learners can download them below the text. A picture or sound that you place in a text shows there instead.">
          <Files place="modules" id={row.id} files={files} kinds={FILE_PLACES.modules.kinds} add="Add a file" />
        </Section>
      </div>

      <nav aria-label="Other days" className="flex flex-wrap justify-between gap-x-8 gap-y-3 border-t pt-6 text-note">
        {before ? (
          <Link href={`${back}/${before.id}`} className="link">
            Day {place - 1}: {before.name}
          </Link>
        ) : (
          <span />
        )}
        {after && (
          <Link href={`${back}/${after.id}`} className="link">
            Day {place + 1}: {after.name}
          </Link>
        )}
      </nav>
    </>
  );
});
