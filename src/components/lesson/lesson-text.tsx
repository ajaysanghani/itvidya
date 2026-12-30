import { Download } from "lucide-react";
import type { ReactNode } from "react";
import { Prose } from "@/components/prose";
import { getText } from "@/i18n";
import { splitLesson, type LessonPart } from "@/lib/lesson";
import { filesIn, listMedia, parseBlocks, withFiles } from "@/lib/markdown";
import type { DayInfo } from "@/server/catalogue";

interface LessonTextProps {
  day: Pick<DayInfo, "id" | "objective" | "materials">;
  markdown: string;
  /** The place to write. The preview of a programme has none. */
  journal?: ReactNode;
}

/** One day of a programme: the reading, the example, the questions, the exercise and the files that come with it. */
export async function LessonText({ day: { id, objective, materials }, markdown, journal }: LessonTextProps) {
  const { learn, programme } = await getText();
  const files = `/api/media/modules/${id}`;
  const shown = filesIn(markdown);
  const downloads = materials.flatMap((name, i) => (shown.has(name) ? [] : { name, url: `${files}/materials/${i}` }));
  const lesson = splitLesson(withFiles(markdown, materials, `${files}/materials`));
  // Files are numbered through the whole day, so each part has to know how many came before it.
  const before = (part: LessonPart) => {
    const parts = Object.entries(lesson);
    const place = parts.findIndex(([name]) => name === part);
    return parts.slice(0, place).reduce((sum, [, text]) => sum + listMedia(parseBlocks(text)).length, 0);
  };
  const prose = (part: LessonPart, className?: string) => (
    <Prose markdown={lesson[part]} lower={1} files={`${files}/text`} firstFile={before(part)} className={className} />
  );

  return (
    <div className="max-w-[42rem] space-y-14 lg:space-y-20">
      <div>
        {objective && (
          <p className="border-l-3 border-indigo pl-5 text-lead">
            <span className="font-semibold">{learn.objective}</span> {objective.charAt(0).toLowerCase() + objective.slice(1)}
          </p>
        )}
        {lesson.introduction && <div className="mt-8">{prose("introduction", "text-lead")}</div>}
      </div>

      {lesson.reading && (
        <section>
          <h2 className="mb-5 text-title-m">{learn.reading}</h2>
          {prose("reading")}
        </section>
      )}

      {lesson.media && (
        <section>
          <h2 className="mb-5 text-title-m">{learn.media}</h2>
          {prose("media")}
        </section>
      )}

      {lesson.example && (
        <section className="bg-cotton-deep p-6 sm:p-8">
          <h2 className="mb-4 text-title-m">{learn.example}</h2>
          {prose("example")}
          <p className="mt-5 text-note text-ink-soft">{programme.examplesNote}</p>
        </section>
      )}

      {lesson.reflect && (
        <section>
          <h2 className="text-title-m">{learn.reflect}</h2>
          <p className="mt-2 mb-5 text-ink-soft">{learn.reflectNote}</p>
          {prose("reflect")}
        </section>
      )}

      {lesson.practise && (
        <section className="border-2 border-indigo p-6 sm:p-8">
          <h2 className="mb-4 text-title-m">{learn.practise}</h2>
          {prose("practise")}
        </section>
      )}

      {(lesson.journal || journal) && (
        <section id="journal">
          <h2 className="mb-4 text-title-m">{learn.journal}</h2>
          {prose("journal")}
          {journal}
        </section>
      )}

      {downloads.length > 0 && (
        <section>
          <h2 className="text-title-m">{learn.materials}</h2>
          <ul className="mt-4 divide-y border-y">
            {downloads.map(({ name, url }) => (
              <li key={url}>
                <a href={url} className="flex items-center gap-3 py-3 font-semibold text-indigo hover:underline">
                  <Download className="size-5 shrink-0" aria-hidden="true" />
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
