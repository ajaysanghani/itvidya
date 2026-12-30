import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SiteFooter } from "./footer";

/** The main part of a page and the footer under it. */
export function PageFrame({ children, className, condensedFooter }: { children: ReactNode; className?: string; condensedFooter?: boolean }) {
  return (
    <>
      <main id="main" tabIndex={-1} className={cn("grow", className)}>
        {children}
      </main>
      <SiteFooter condensed={condensedFooter} />
    </>
  );
}

/** The heading of an ordinary page. */
export function PageHeading({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="wrap pt-10 pb-10 lg:pt-16 lg:pb-14">
      <h1 className="max-w-[20ch] text-title-xl">{title}</h1>
      {lead && <p className="mt-5 max-w-[38rem] text-lead text-ink-soft">{lead}</p>}
      {children}
    </div>
  );
}
