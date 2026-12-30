import NextLink from "next/link";
import type { Cloth } from "@/brand/brand";
import { shapeAt } from "@/brand/knots";
import { cn } from "@/lib/utils";

/** On a phone a row of knots is a week. On a wide screen it is three. */
const NARROW = 7;
const WIDE = 21;

interface ClothStripProps {
  days: number;
  cloth: Cloth;
  /** Which days are done, counted from 1. Leave it out for a cover. */
  done?: ReadonlySet<number>;
  /** The day that is next. */
  current?: number;
  /** Seven knots to a row at every width, for narrow places. */
  narrow?: boolean;
  /** What the picture says, for people who cannot see it. */
  label?: string;
  /** Turns every knot into a link to its day. */
  links?: { href: string; label: string; here?: boolean }[];
  className?: string;
}

/** A length of cloth laid out flat. Its length is the time it takes: one knot for each day. */
export function ClothStrip({ days, cloth, done, current, narrow, label, links, className }: ClothStripProps) {
  const wide = narrow ? NARROW : WIDE;
  const percent = (part: number, whole: number) => `${(Math.min(part, whole) / whole) * 100}%`;
  const Row = links ? "ol" : "div";
  return (
    <div
      data-cloth={cloth}
      className={cn("cloth w-(--strip) py-1.5 lg:w-(--strip-wide)", className)}
      style={{ "--strip": percent(days, NARROW), "--strip-wide": percent(days, wide) } as React.CSSProperties}
      role={label && !links ? "img" : undefined}
      aria-label={links ? undefined : label}
      aria-hidden={label || links ? undefined : true}
    >
      <Row
        className="flex flex-wrap"
        aria-label={links ? label : undefined}
        style={{ "--knot": `${100 / Math.min(days, NARROW)}%`, "--knot-wide": `${100 / Math.min(days, wide)}%` } as React.CSSProperties}
      >
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1;
          const whole = !done || done.has(day);
          const next = done !== undefined && current === day && !whole;
          const shape = shapeAt(i, days);
          const link = links?.[i];
          const size = "aspect-square w-(--knot) lg:w-(--knot-wide)";
          const knot = (
            <svg viewBox="-52 -52 104 104" className={cn("block", link ? "w-full" : size)} key={day} aria-hidden="true">
              <use href={`#ring-${shape}`} fill="var(--cloth-knot)" opacity={whole || next ? 1 : 0.5} />
              {(whole || next) && <use href={`#dot-${shape}`} fill={next ? "var(--cloth-spot)" : "var(--cloth-knot)"} />}
            </svg>
          );
          if (!link) return knot;
          return (
            <li key={day} className={size}>
              <NextLink
                href={link.href}
                aria-label={link.label}
                aria-current={link.here ? "page" : undefined}
                title={link.label}
                className="block border-b-3 border-transparent transition-colors hover:border-knot/60 aria-[current]:border-knot"
              >
                {knot}
              </NextLink>
            </li>
          );
        })}
      </Row>
    </div>
  );
}
