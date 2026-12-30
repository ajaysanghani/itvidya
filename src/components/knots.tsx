import { arrange, bounds, knotShape, KNOT_SHAPES, shapeAt } from "@/brand/knots";
import { cn } from "@/lib/utils";

/** The few hand-drawn knots, once per page. The root layouts include it. */
export function KnotShapes() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {Array.from({ length: KNOT_SHAPES }, (_, i) => {
          const { ring, dot } = knotShape(i);
          return (
            <g key={i}>
              <path id={`ring-${i}`} d={ring} fillRule="evenodd" />
              <path id={`dot-${i}`} d={dot} />
            </g>
          );
        })}
      </defs>
    </svg>
  );
}

export interface KnotsProps {
  /** How many days, and so how many knots. */
  days: number;
  /** Which days are done, counted from 1. Leave it out for a cover, where every knot is shown whole. */
  done?: ReadonlySet<number>;
  /** The day that is next. */
  current?: number;
  /** Fold it long and narrow, as on a line. */
  hanging?: boolean;
  /** Tie the knots one after another when the page opens. */
  tie?: boolean;
  /** What the picture says, for people who cannot see it. Without it, the picture is skipped. */
  label?: string;
  className?: string;
}

/** The knots of a cloth: a ring for each day, and a dot in the ring once the day is done. */
export function Knots({ days, done, current, hanging, tie, label, className }: KnotsProps) {
  const points = arrange(days, hanging);
  const box = bounds(points);
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      className={cn("block h-auto w-full overflow-visible", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {points.map((point, i) => {
        const day = i + 1;
        const whole = !done || done.has(day);
        const next = done !== undefined && current === day && !whole;
        const shape = shapeAt(i, days);
        return (
          <g key={day} transform={`translate(${point.x} ${point.y})`}>
            <use href={`#ring-${shape}`} fill="var(--cloth-knot)" opacity={whole || next ? 1 : 0.5} />
            {(whole || next) && (
              <use
                href={`#dot-${shape}`}
                fill={next ? "var(--cloth-spot)" : "var(--cloth-knot)"}
                className={tie ? "animate-tie" : undefined}
                style={tie ? { animationDelay: `${0.35 + i * 0.13}s` } : undefined}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
