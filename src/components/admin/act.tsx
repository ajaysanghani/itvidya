"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { useErrorText } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Confirm } from "@/components/ui/confirm";
import type { ActionResult } from "@/lib/result";

/** Runs a Server Action, says what happened, and draws the page again with the new state. */
export function useAct() {
  const router = useRouter();
  const say = useErrorText();
  const [busy, start] = useTransition();
  const act = <Data,>(action: () => Promise<ActionResult<Data>>, { done, onDone, next }: { done?: string; onDone?: (data: Data | undefined) => void; next?: string } = {}) =>
    start(async () => {
      const result = await action().catch(() => ({ ok: false, error: "failed" }) as ActionResult<Data>);
      if (!result.ok) {
        toast.error(say(result.error ?? Object.values(result.fields ?? {})[0] ?? "failed"));
        return;
      }
      if (done) toast.success(done);
      onDone?.(result.data);
      if (next) router.push(next);
      else router.refresh();
    });
  return { act, busy };
}

interface ActProps extends Omit<ComponentProps<typeof Button>, "onClick" | "asChild"> {
  /** A Server Action that already knows what it is about: publish.bind(null, id) */
  action: () => Promise<ActionResult<unknown>>;
  /** Said once it has worked. */
  done?: string;
  /** Where to go then. Otherwise the page stays. */
  next?: string;
  /** Asked first. */
  confirm?: { title: string; body: ReactNode; yes: string; look?: "main" | "danger" };
}

/** A button that does one thing on the server. */
export function Act({ action, done, next, confirm, disabled, ...button }: ActProps) {
  const { act, busy } = useAct();
  const run = () => act(action, { done, next });
  if (!confirm) return <Button {...button} disabled={disabled || busy} onClick={run} />;
  return (
    <Confirm {...confirm} no="Cancel" onYes={run}>
      <Button {...button} disabled={disabled || busy} />
    </Confirm>
  );
}
