import { pillarCloth } from "@/components/cloths";
import { Link } from "@/components/link";
import { ClothStrip } from "@/components/strip";
import { currentLang, getText } from "@/i18n";
import { price } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProgrammeInfo } from "@/server/catalogue";

/** A programme in a list: its cloth, its name and what someone needs to know to choose. */
export async function ProgrammeRow({
  programme,
  heading: Heading = "h3",
  narrow,
}: {
  programme: ProgrammeInfo;
  heading?: "h2" | "h3";
  /** For a place that is only half as wide as the page. */
  narrow?: boolean;
}) {
  const { programme: text } = await getText();
  const lang = await currentLang();
  return (
    <article className="group relative">
      <ClothStrip
        days={programme.days.length}
        cloth={pillarCloth[programme.pillar]}
        narrow={narrow}
        className="transition-[padding] duration-300 group-focus-within:py-3 group-hover:py-3"
      />
      <div className={cn("mt-4 grid gap-x-12 gap-y-2", !narrow && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        <div>
          <Heading className="text-title-m">
            <Link href={`/programmes/${programme.slug}`} className="after:absolute after:inset-0 group-hover:text-indigo">
              {programme.name}
            </Link>
          </Heading>
          <p className="text-note text-ink-soft">{programme.pillar}</p>
        </div>
        <div>
          <p>{programme.summary}</p>
          <p className="mt-2 flex flex-wrap gap-x-6 text-note">
            <span className="font-semibold">{programme.price ? price(programme.price, lang) : text.free}</span>
            <span>{text.days(programme.days.length)}</span>
            <span className="text-ink-soft">{text.minutesADay(programme.minutes)}</span>
          </p>
        </div>
      </div>
    </article>
  );
}
