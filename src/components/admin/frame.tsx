import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Waiting } from "@/components/site/waiting";
import { cn } from "@/lib/utils";
import { requireAdmin, type Member } from "@/server/session";

/**
 * Every page of the administration is made with this. It asks who is there before it reads or draws
 * anything, so a page cannot forget to.
 */
export function adminPage<Props>(draw: (props: Props, admin: Member) => Promise<ReactNode>) {
  async function Checked({ props }: { props: Props }) {
    const admin = await requireAdmin();
    return (
      <main id="main" tabIndex={-1} className="max-w-[72rem] px-(--gutter) pt-8 pb-20 lg:pt-12">
        {await draw(props, admin)}
      </main>
    );
  }
  return function AdminPage(props: Props) {
    return (
      <Suspense fallback={<Waiting />}>
        <Checked props={props} />
      </Suspense>
    );
  };
}

interface HeadingProps {
  title: ReactNode;
  /** The page above this one. */
  back?: { href: string; label: string };
  note?: ReactNode;
  /** What can be done here. */
  children?: ReactNode;
}

export function Heading({ title, back, note, children }: HeadingProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pb-8">
      <div className="min-w-0">
        {back && (
          <p className="mb-2 text-note">
            <Link href={back.href} className="link text-ink-soft">
              {back.label}
            </Link>
          </p>
        )}
        <h1 className="text-title-l">{title}</h1>
        {note && <div className="mt-2.5 flex max-w-[44rem] flex-wrap items-center gap-x-4 gap-y-1.5 text-note text-ink-soft">{note}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </header>
  );
}

/** A part of a page. Its name stands beside it on wide screens. */
export function Section({ title, note, wide, children }: { title: ReactNode; note?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section className={cn("border-t py-9", !wide && "grid gap-x-12 gap-y-5 xl:grid-cols-[14rem_minmax(0,1fr)]")}>
      <div className={cn(wide && "mb-5")}>
        <h2 className="text-title-s">{title}</h2>
        {note && <div className="mt-1.5 max-w-[42rem] text-note text-ink-soft">{note}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const tones = {
  good: "bg-leaf-wash text-leaf",
  open: "bg-indigo-wash text-indigo",
  quiet: "bg-cotton-deep text-ink-soft",
  bad: "bg-madder-wash text-madder",
};

const toneOf: Record<string, keyof typeof tones> = {
  Published: "good",
  Active: "good",
  Completed: "good",
  Paid: "good",
  Accepted: "good",
  Ready: "good",
  New: "open",
  "In review": "open",
  "For testing": "open",
  Failed: "bad",
  Paused: "bad",
  Missing: "bad",
};

/** The state of a row, always in words. */
export function Status({ children }: { children: string }) {
  return (
    <span className={cn("inline-block rounded-brand px-2 py-0.5 text-small font-semibold whitespace-nowrap", tones[toneOf[children] ?? "quiet"])}>{children}</span>
  );
}

interface Column {
  label: ReactNode;
  /** Left out on phones. */
  wide?: boolean;
  /** Figures stand at the right edge, so that they can be compared. */
  figure?: boolean;
}

const cellClass = ({ wide, figure }: Pick<Column, "wide" | "figure">) => cn("pr-5 align-top last:pr-0", figure && "text-right tabular-nums", wide && "hidden md:table-cell");

/** A list with columns. On phones it keeps the columns that matter most. */
export function Table({ label, columns, rows }: { label: string; columns: Column[]; rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full border-collapse text-note">
        <thead>
          <tr className="border-b border-line-strong text-left">
            {columns.map((column, i) => (
              <th key={i} scope="col" className={cn("pb-2 font-semibold", cellClass(column))}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key} className="border-b">
              {cells.map((cell, i) => (
                <td key={i} className={cn("py-3", cellClass(columns[i]))}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The name of a row, which opens it, and a short line under it. */
export function RowName({ href, note, children }: { href: string; note?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Link href={href} className="font-semibold text-indigo hover:underline">
        {children}
      </Link>
      {note && <span className="block text-small text-ink-soft">{note}</span>}
    </>
  );
}

/** What to do where there is nothing yet. */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="max-w-[42rem] rounded-brand bg-cotton-deep px-5 py-6 text-ink-soft">{children}</div>;
}

/** One choice out of a few, kept in the address so that it can be shared and goes back with the browser. */
export function Choices({ label, choices, current }: { label: string; choices: { label: string; value: string; href: string }[]; current: string }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-note">
        {choices.map((choice) => (
          <li key={choice.value}>
            <Link
              href={choice.href}
              scroll={false}
              aria-current={choice.value === current ? "true" : undefined}
              className="inline-block border-b-2 border-transparent py-1.5 text-ink-soft hover:border-indigo/40 aria-[current]:border-indigo aria-[current]:font-semibold aria-[current]:text-ink"
            >
              {choice.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Pairs of a name and a value. */
export function Facts({ facts }: { facts: [string, ReactNode][] }) {
  return (
    <dl className="divide-y border-y text-note">
      {facts.map(([name, value]) => (
        <div key={name} className="grid gap-x-6 py-2.5 sm:grid-cols-[14rem_minmax(0,1fr)]">
          <dt className="text-ink-soft">{name}</dt>
          <dd className="wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
