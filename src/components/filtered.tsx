"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FilteredProps {
  /** The choices. The first one shows everything. */
  filters: { id: string; label: string }[];
  label: string;
  items: { id: string; tags: string[]; node: ReactNode }[];
  /** Shown when nothing fits. */
  empty: ReactNode;
  className?: string;
}

/**
 * A list with a few choices above it. The choice is kept in the address (?show=free), so that it can
 * be linked to, and the ready-made page holds the whole list for search engines and slow connections.
 */
export function Filtered(props: FilteredProps) {
  return (
    <Suspense fallback={<List {...props} show="" />}>
      <FromAddress {...props} />
    </Suspense>
  );
}

function FromAddress(props: FilteredProps) {
  const wanted = useSearchParams().get("show") ?? "";
  return <List {...props} show={props.filters.some((filter) => filter.id === wanted) ? wanted : ""} />;
}

function List({ filters, label, items, empty, className, show }: FilteredProps & { show: string }) {
  const [all] = filters;
  const active = show || all.id;
  const visible = items.filter((item) => active === all.id || item.tags.includes(active));

  const choose = (id: string) => {
    const url = new URL(window.location.href);
    if (id === all.id) url.searchParams.delete("show");
    else url.searchParams.set("show", id);
    window.history.replaceState(null, "", url);
  };

  return (
    <>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={filter.id === active}
            onClick={() => choose(filter.id)}
            className="min-h-11 rounded-brand border border-line-strong px-4 py-1.5 text-note font-semibold transition-colors hover:border-indigo hover:text-indigo aria-pressed:border-indigo aria-pressed:bg-indigo aria-pressed:text-cotton"
          >
            {filter.label}
          </button>
        ))}
      </div>
      {visible.length ? (
        <ul className={cn(className)}>
          {visible.map((item) => (
            <li key={item.id}>{item.node}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-lead text-ink-soft">{empty}</p>
      )}
    </>
  );
}
