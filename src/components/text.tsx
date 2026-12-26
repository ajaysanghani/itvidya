import Link from "next/link";
import { Fragment, type ReactNode } from "react";

/** One or more Hindi words in a row, with the spaces, dashes and full stops between them. */
const HINDI = /([\u0900-\u097F]+(?:[\s\u2013-]+[\u0900-\u097F]+)*)/;
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/;

function withHindi(text: string): ReactNode[] {
  // split() with a captured group puts the Hindi runs at the odd positions.
  return text.split(HINDI).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="hi">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** Shows a line from src/content/, with its Hindi marked as Hindi and its [links](/source) working. */
export function Text({ children }: { children: string }) {
  const parts = children.split(LINK);
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    out.push(<Fragment key={i}>{withHindi(parts[i])}</Fragment>);
    if (i + 2 < parts.length) {
      out.push(
        <Link key={`${i}-link`} href={parts[i + 2]}>
          {parts[i + 1]}
        </Link>,
      );
    }
  }
  return out;
}
