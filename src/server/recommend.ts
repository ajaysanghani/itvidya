import type { Pillar } from "@/data/lists";
import type { ProgrammeInfo } from "./catalogue";

/**
 * What someone might like next: something they have not taken, from the pillars they are interested in,
 * and close to what they already know. Beginners are shown something short and free first.
 */
export function recommend(
  programmes: ProgrammeInfo[],
  { taken, interests, limit = 2 }: { taken: ReadonlySet<string>; interests: readonly Pillar[]; limit?: number },
): ProgrammeInfo[] {
  const known = new Set(programmes.filter((programme) => taken.has(programme.slug)).flatMap((programme) => programme.domains));
  const score = (programme: ProgrammeInfo) =>
    (interests.includes(programme.pillar) ? 4 : 0) +
    Math.min(2, programme.domains.filter((slug) => known.has(slug)).length) +
    (taken.size === 0 && programme.price === 0 ? 3 : 0) -
    programme.days.length / 100;
  return programmes
    .filter((programme) => programme.open && !taken.has(programme.slug))
    .map((programme) => ({ programme, score: score(programme) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ programme }) => programme);
}
