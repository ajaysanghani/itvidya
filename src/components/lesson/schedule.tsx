import { Link } from "@/components/link";
import { currentLang, getText } from "@/i18n";
import { addDays, dayInIndia, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProgrammeInfo } from "@/server/catalogue";
import { progressOf, type Enrolment } from "@/server/enrolments";

interface ScheduleProps {
  programme: ProgrammeInfo;
  enrolment: Enrolment;
  here?: number;
  /** For the side of a page. */
  compact?: boolean;
}

/** Every day with the date that is suggested for it: one day after another, from the day of enrolment. */
export async function Schedule({ programme, enrolment, here, compact }: ScheduleProps) {
  const { learn, programme: words } = await getText();
  const lang = await currentLang();
  const progress = progressOf(enrolment, programme);
  const today = dayInIndia();
  const first = enrolment.enrolledOn ? dayInIndia(new Date(enrolment.enrolledOn)) : today;
  const when = (day: number) => {
    const date = addDays(first, day - 1);
    if (date === today) return learn.today;
    if (date === addDays(today, 1)) return learn.tomorrow;
    return shortDate(date, lang);
  };

  return (
    <ol className="divide-y border-y">
      {programme.days.map((day) => {
        const done = progress.done.has(day.day);
        return (
          <li
            key={day.slug}
            className={cn("group relative grid gap-x-4", compact ? "grid-cols-[2rem_1fr] py-2.5 text-note" : "grid-cols-[2.75rem_1fr_auto] items-baseline py-4 sm:grid-cols-[3.5rem_1fr_auto]")}
          >
            <span className={cn("font-heading leading-snug text-indigo", compact ? "text-body" : "text-title-m")} aria-hidden="true">
              {day.day}
            </span>
            <div>
              <Link
                href={`/learn/${programme.slug}/${day.day}`}
                aria-current={here === day.day ? "page" : undefined}
                className={cn("after:absolute after:inset-0 group-hover:text-indigo aria-[current]:font-semibold", !compact && "font-heading text-title-s")}
              >
                <span className="sr-only">{words.day(day.day)}: </span>
                {day.name}
              </Link>
              {compact ? (
                <p className="text-ink-soft">{done ? learn.done : when(day.day)}</p>
              ) : (
                day.objective && <p className="mt-0.5 text-ink-soft">{day.objective}</p>
              )}
            </div>
            {!compact && <p className={cn("text-note", done ? "font-semibold text-leaf" : "text-ink-soft")}>{done ? learn.done : when(day.day)}</p>}
          </li>
        );
      })}
    </ol>
  );
}
