"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { longDate, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface Series {
  name: string;
  /** One number for each day. */
  values: number[];
}

const colours = [
  { line: "stroke-chart-one", area: "fill-chart-one/10", mark: "bg-chart-one" },
  { line: "stroke-chart-two", area: "fill-chart-two/10", mark: "bg-chart-two" },
];

/** A scale in round steps, 1, 2, 5, 10, 20 and so on, with at most four lines above zero. */
function toScale(highest: number) {
  const rough = Math.max(highest, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? 1);
  const count = Math.max(1, Math.ceil(highest / step));
  return { top: count * step, lines: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

const count = new Intl.NumberFormat("en-IN");

/** How something went from day to day. Every number can also be read with the keyboard, or as a table. */
export function LineChart({ title, days, series, empty }: { title: string; days: string[]; series: Series[]; empty: string }) {
  const [at, setAt] = useState<number>();
  const highest = Math.max(...series.flatMap(({ values }) => values));
  const last = days.length - 1;
  const { top, lines } = toScale(highest);
  const across = (i: number) => `${(i / last) * 100}%`;

  const point = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt(Math.min(last, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * last))));
  };
  const step = (event: KeyboardEvent<HTMLElement>) => {
    const now = at ?? last;
    const next = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, PageDown: now - 7, PageUp: now + 7, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setAt(Math.min(last, Math.max(0, next)));
  };
  const say = (i: number) => `${longDate(days[i])}: ${series.map(({ name, values }) => `${count.format(values[i])} ${name.toLowerCase()}`).join(", ")}`;

  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-title-s">{title}</h3>
        {series.length > 1 && (
          <ul className="flex flex-wrap gap-x-5 text-note text-ink-soft">
            {series.map(({ name }, i) => (
              <li key={name} className="flex items-center gap-2">
                <span className={cn("h-0.5 w-5", colours[i].mark)} aria-hidden="true" />
                {name}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
      {highest === 0 ? (
        <p className="mt-4 border-y py-10 text-note text-ink-soft">{empty}</p>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-small text-ink-soft tabular-nums">
            <div className="relative h-52" aria-hidden="true">
              {/* As wide as the longest number. */}
              <span className="invisible">{count.format(top)}</span>
              {lines.map((line) => (
                <span key={line} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - line / top) * 100}%` }}>
                  {count.format(line)}
                </span>
              ))}
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label={`${title}, day by day`}
              aria-valuemin={0}
              aria-valuemax={last}
              aria-valuenow={at ?? last}
              aria-valuetext={say(at ?? last)}
              className="relative h-52 cursor-crosshair touch-pan-y"
              onPointerMove={point}
              onPointerDown={point}
              onPointerLeave={() => setAt(undefined)}
              onFocus={(event) => event.currentTarget.matches(":focus-visible") && setAt(at ?? last)}
              onBlur={() => setAt(undefined)}
              onKeyDown={step}
            >
              {lines.map((line) => (
                <div key={line} className={cn("absolute inset-x-0 border-t", line === 0 && "border-line-strong")} style={{ top: `${(1 - line / top) * 100}%` }} />
              ))}
              <svg viewBox={`0 0 ${last} ${top}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
                {series.map(({ name, values }, i) => {
                  const line = values.map((value, day) => `${day ? "L" : "M"}${day} ${top - value}`).join("");
                  return (
                    <g key={name}>
                      {series.length === 1 && <path d={`${line}L${last} ${top}L0 ${top}Z`} className={colours[i].area} />}
                      <path d={line} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className={colours[i].line} />
                    </g>
                  );
                })}
              </svg>
              {at !== undefined && (
                <>
                  <div className="pointer-events-none absolute inset-y-0 w-px bg-line-strong" style={{ left: across(at) }} />
                  {series.map(({ name, values }, i) => (
                    <div
                      key={name}
                      className={cn("pointer-events-none absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-cotton", colours[i].mark)}
                      style={{ left: across(at), top: `${(1 - values[at] / top) * 100}%` }}
                    />
                  ))}
                  <div
                    className={cn("pointer-events-none absolute top-0 z-10 w-max rounded-brand border bg-paper px-3 py-2 shadow-md shadow-ink/10", at > last / 2 ? "-translate-x-[calc(100%+0.75rem)]" : "translate-x-3")}
                    style={{ left: across(at) }}
                  >
                    <p>{shortDate(days[at])}</p>
                    {series.map(({ name, values }, i) => (
                      <p key={name} className="flex items-center gap-2">
                        {series.length > 1 && <span className={cn("h-0.5 w-3", colours[i].mark)} />}
                        <span className="text-note font-semibold text-ink">{count.format(values[at])}</span>
                        {name.toLowerCase()}
                      </p>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="col-start-2 mt-2 flex justify-between" aria-hidden="true">
              <span>{shortDate(days[0])}</span>
              <span className="hidden sm:inline">{shortDate(days[Math.round(last / 2)])}</span>
              <span>{shortDate(days[last])}</span>
            </div>
          </div>
          <details className="mt-3 text-note">
            <summary className="w-fit text-ink-soft hover:text-indigo">Show as a table</summary>
            <div className="mt-3 max-h-80 overflow-y-auto" tabIndex={0} role="region" aria-label={`${title}, as a table`}>
              <table className="w-full max-w-md">
                <thead className="sticky top-0 bg-cotton text-left">
                  <tr>
                    <th scope="col" className="py-1.5 font-semibold">
                      Day
                    </th>
                    {series.map(({ name }) => (
                      <th key={name} scope="col" className="py-1.5 text-right font-semibold">
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {days
                    .map((day, i) => (
                      <tr key={day} className="border-t">
                        <th scope="row" className="py-1.5 text-left font-normal">
                          {longDate(day)}
                        </th>
                        {series.map(({ name, values }) => (
                          <td key={name} className="py-1.5 text-right">
                            {count.format(values[i])}
                          </td>
                        ))}
                      </tr>
                    ))
                    .reverse()}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </figure>
  );
}
