"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import type { Cloth } from "@/brand/brand";
import { useErrorText } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useLang, useText } from "@/i18n/client";
import { setDayDone } from "@/server/actions/learning";

interface CompleteDayProps {
  programme: string;
  day: string;
  done: boolean;
  cloth: Cloth;
  /** Which of the drawn knots stands for this day. */
  shape: number;
  /** Where to go afterwards. */
  next: { href: string; label: string };
}

/** The knot of the day. It is an empty ring until the day is done, and then the dot is tied in. */
export function CompleteDay({ programme, day, done, cloth, shape, next }: CompleteDayProps) {
  const { learn } = useText();
  const { lang } = useLang();
  const say = useErrorText();
  const router = useRouter();
  const [busy, start] = useTransition();
  const [shown, show] = useOptimistic(done);

  const set = (value: boolean) =>
    start(async () => {
      show(value);
      const result = await setDayDone(programme, day, value, lang).catch(() => ({ ok: false, error: "failed" }) as const);
      if (!result.ok) toast.error(say(result.error));
      router.refresh();
    });

  return (
    <section data-cloth={cloth} className="cloth flex max-w-[42rem] flex-wrap items-center gap-x-8 gap-y-5 p-6 sm:p-8" aria-live="polite">
      <svg viewBox="-42 -42 84 84" className="size-24 shrink-0 sm:size-28" aria-hidden="true">
        <use href={`#ring-${shape}`} fill="var(--cloth-knot)" />
        {shown && <use href={`#dot-${shape}`} fill="var(--cloth-knot)" className={done ? undefined : "animate-tie"} />}
      </svg>
      <div className="min-w-60 flex-1">
        <h2 className="text-title-m">{shown ? learn.completed : learn.ready}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {shown ? (
            <>
              <Button asChild look="on-cloth">
                <Link href={next.href}>{next.label}</Link>
              </Button>
              <button type="button" className="link px-2 py-2 text-note" onClick={() => set(false)} disabled={busy}>
                {learn.undo}
              </button>
            </>
          ) : (
            <Button look="on-cloth" onClick={() => set(true)} aria-disabled={busy}>
              {learn.complete}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
