"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useErrorText } from "@/components/forms/fields";
import { useText } from "@/i18n/client";
import { subscribe } from "@/server/actions/forms";

/** A plain form, so that the home page stays light. It also works before our scripts have loaded. */
export function NewsletterForm({ source }: { source: string }) {
  const { forms } = useText();
  const say = useErrorText();
  const id = useId();
  const [answer, action, working] = useActionState(subscribe, null);
  const thanks = useRef<HTMLParagraphElement>(null);
  const problem = answer && !answer.ok ? say(answer.fields?.email ?? answer.error ?? "failed") : undefined;

  useEffect(() => {
    if (answer?.ok) thanks.current?.focus();
  }, [answer]);

  if (answer?.ok) {
    return (
      <p ref={thanks} tabIndex={-1} role="status" className="text-lead">
        {forms.subscribed}
      </p>
    );
  }
  return (
    <form action={action} noValidate className="w-full max-w-[34rem]">
      <label htmlFor={id} className="font-semibold">
        {forms.email}
      </label>
      <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
        <Input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : `${id}-note`}
        />
        <Button type="submit" aria-disabled={working}>
          {working ? forms.working : forms.subscribe}
        </Button>
      </div>
      <input type="hidden" name="source" value={source} />
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input name="homepage" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {problem ? (
        <p id={`${id}-problem`} role="alert" className="mt-2 text-note font-semibold text-madder">
          {problem}
        </p>
      ) : (
        <p id={`${id}-note`} className="mt-2 text-note text-ink-soft">
          {forms.newsletterConsent}
        </p>
      )}
    </form>
  );
}
