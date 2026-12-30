import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminPage, Heading } from "@/components/admin/frame";
import { LessonText } from "@/components/lesson/lesson-text";
import { Button } from "@/components/ui/button";
import { joinLesson } from "@/lib/lesson";
import { getDay } from "@/server/admin/content";

export const metadata: Metadata = { title: "Preview of a day" };

/** A day as learners will see it, also while it is a draft. */
export default adminPage<PageProps<"/admin/programmes/[id]/[day]/preview">>(async ({ params }) => {
  const { id, day } = await params;
  const details = await getDay(id, day);
  if (!details) notFound();
  const { row, programme, lesson, place } = details;
  const editor = `/admin/programmes/${programme.id}/${row.id}`;
  return (
    <>
      <Heading title={row.name} back={{ href: editor, label: "Back to editing" }} note={`Day ${place} of ${programme.name}, as learners will see it. The box for their journal follows after the last part.`}>
        <Button asChild look="outline">
          <Link href={editor}>Edit</Link>
        </Button>
      </Heading>
      <div className="max-w-[42rem] space-y-14 border-t pt-10">
        <LessonText day={{ id: row.id, objective: row.objective, materials: row.materials.map((file) => file.name) }} markdown={joinLesson(lesson)} />
      </div>
    </>
  );
});
