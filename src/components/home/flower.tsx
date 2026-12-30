"use client";

import Link from "next/link";
import { useState } from "react";
import { arrange, bounds, shapeAt } from "@/brand/knots";
import { cn } from "@/lib/utils";

interface Day {
  name: string;
  label: string;
  objective: string;
}

/** The seven days of Know Yourself. Choosing a knot, by pointer, finger or keyboard, shows its topic. */
export function Flower({ days, caption, programme }: { days: Day[]; caption: string; programme: { href: string; label: string } }) {
  const [chosen, setChosen] = useState<number>();
  const points = arrange(days.length);
  const box = bounds(points, 40);
  const day = chosen === undefined ? undefined : days[chosen];
  const percent = (value: number, from: number, size: number) => `${((value - from) / size) * 100}%`;

  return (
    <div className="mx-auto w-full max-w-[31rem]">
      <div className="relative" onPointerLeave={(e) => e.pointerType === "mouse" && setChosen(undefined)}>
        <svg viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} className="block h-auto w-full overflow-visible" aria-hidden="true">
          {points.map((point, i) => (
            <g key={i} transform={`translate(${point.x} ${point.y})`}>
              <use href={`#ring-${shapeAt(i, days.length)}`} fill="var(--cloth-knot)" />
              <use
                href={`#dot-${shapeAt(i, days.length)}`}
                fill={chosen === i ? "var(--cloth-spot)" : "var(--cloth-knot)"}
                className="animate-tie"
                style={{ animationDelay: `${0.35 + i * 0.13}s` }}
              />
            </g>
          ))}
        </svg>
        {points.map((point, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={chosen === i}
            onPointerEnter={(e) => e.pointerType === "mouse" && setChosen(i)}
            onFocus={() => setChosen(i)}
            onClick={() => setChosen(i)}
            className="absolute aspect-square w-[27%] -translate-1/2 rounded-full"
            style={{ left: percent(point.x, box.x, box.width), top: percent(point.y, box.y, box.height) }}
          >
            <span className="sr-only">
              {days[i].label}: {days[i].name}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-6 min-h-29 text-center" aria-live="polite">
        {day ? (
          <>
            <p className="font-heading text-title-s">
              {day.label}: {day.name}
            </p>
            <p className="mx-auto mt-1.5 max-w-[26rem] text-note text-on-ground-soft">{day.objective}</p>
          </>
        ) : (
          <p className={cn("mx-auto max-w-[20rem] text-note text-on-ground-soft")}>
            {caption}{" "}
            <Link href={programme.href} className="link text-on-ground">
              {programme.label}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
