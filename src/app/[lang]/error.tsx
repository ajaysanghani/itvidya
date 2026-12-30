"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useLang, useText } from "@/i18n/client";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { errorPage } = useText();
  const { path } = useLang();
  useEffect(() => console.error(error), [error]);
  return (
    <main id="main" tabIndex={-1} className="wrap grow py-16 lg:py-24">
      <h1 className="max-w-[20ch] text-title-xl">{errorPage.title}</h1>
      <p className="mt-5 max-w-[38rem] text-lead text-ink-soft">{errorPage.body}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>{errorPage.again}</Button>
        <Button asChild look="outline">
          <Link href={path("/contact")}>{errorPage.contact}</Link>
        </Button>
      </div>
    </main>
  );
}
