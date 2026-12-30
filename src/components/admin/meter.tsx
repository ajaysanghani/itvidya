const share = new Intl.NumberFormat("en-IN", { style: "percent", maximumFractionDigits: 0 });

/** A part of a whole in words: 12%. Nothing is said about a share of nothing. */
export const toShare = (part: number, whole: number) => (whole > 0 ? share.format(part / whole) : "–");

/** How many of a number of people came so far, as figures and as a bar. */
export function Meter({ part, whole }: { part: number; whole: number }) {
  if (!whole) return <span className="text-ink-soft">–</span>;
  return (
    <span className="inline-flex items-center gap-3">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-chart-one/20" aria-hidden="true">
        <span className="block h-full rounded-full bg-chart-one" style={{ width: `${(part / whole) * 100}%` }} />
      </span>
      <span className="min-w-16 text-left tabular-nums">
        {part} <span className="text-ink-soft">({toShare(part, whole)})</span>
      </span>
    </span>
  );
}
