"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main id="main" tabIndex={-1} className="px-(--gutter) py-16 lg:py-24">
      <h1 className="text-title-l">This page could not be shown</h1>
      <p className="mt-4 max-w-[38rem] text-lead text-ink-soft">
        Nothing you saved is lost. Notion may be slow or busy at the moment. Please try again in a minute. If it keeps happening, the logs of the site say what went wrong.
      </p>
      <Button className="mt-8" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
