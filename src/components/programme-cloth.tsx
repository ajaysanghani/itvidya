import { pillarCloth } from "@/components/cloths";
import { Knots } from "@/components/knots";
import { Link } from "@/components/link";
import { currentLang, getText } from "@/i18n";
import { price } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProgrammeInfo } from "@/server/catalogue";

export async function ProgrammeFacts({ programme, className }: { programme: Pick<ProgrammeInfo, "days" | "price" | "minutes">; className?: string }) {
  const { programme: text } = await getText();
  const lang = await currentLang();
  return (
    <p className={cn("flex flex-wrap gap-x-4", className)}>
      <span>{text.days(programme.days.length)}</span>
      <span className="font-semibold">{programme.price ? price(programme.price, lang) : text.free}</span>
    </p>
  );
}

/**
 * A programme as a hanging cloth. Every knot is one day and all knots have the same size, so a
 * longer programme is a longer cloth.
 */
export async function HangingCloth({ programme, className }: { programme: ProgrammeInfo; className?: string }) {
  return (
    <Link
      href={`/programmes/${programme.slug}`}
      data-cloth={pillarCloth[programme.pillar]}
      className={cn(
        "cloth cloth-end group relative flex flex-col px-5 pt-6 pb-11 transition-[padding] duration-300 hover:pb-15 focus-visible:pb-15",
        className,
      )}
    >
      <h3 className="text-title-m lg:min-h-[2.4em] lg:text-[clamp(1.375rem,1.95vw,1.8125rem)]">{programme.name}</h3>
      <ProgrammeFacts programme={programme} className="mt-1.5 text-note text-on-ground-soft" />
      <div className="mx-auto mt-7 w-full max-w-44">
        <Knots days={programme.days.length} hanging />
      </div>
    </Link>
  );
}
