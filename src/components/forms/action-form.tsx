"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { FormProvider, useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { ZodType } from "zod";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
import type { ActionResult } from "@/lib/result";
import { cn } from "@/lib/utils";
import { useErrorText } from "./fields";

interface ActionFormProps<Values extends FieldValues, Data> {
  schema: ZodType<Values, Values>;
  defaults: DefaultValues<Values>;
  /** A Server Action. It checks everything again: what the browser says is never trusted. */
  action: (values: Values, sent: Sent) => Promise<ActionResult<Data>>;
  onDone?: (data: Data) => void;
  /** Shown in place of the form once it has been sent. */
  thanks?: ReactNode;
  submit: ReactNode;
  submitLook?: "main" | "outline" | "danger";
  /** Empty the form again after it was sent. */
  clear?: boolean;
  className?: string;
  children: ReactNode;
  /** Something beside the button. */
  aside?: ReactNode;
  /** How the row with the button looks. */
  footerClass?: string;
}

/** Helps the server to tell people from programs that fill in forms. */
export interface Sent {
  homepage: string;
  elapsed: number;
}

/** What someone typed before this script had loaded, which can happen on a slow connection. */
function typedAlready<Values extends FieldValues>(id: string, defaults: DefaultValues<Values>): DefaultValues<Values> {
  if (typeof document === "undefined") return defaults;
  const form = document.getElementById(id);
  if (!(form instanceof HTMLFormElement)) return defaults;
  const values: Record<string, unknown> = { ...defaults };
  for (const [name, value] of Object.entries(values)) {
    const field = form.elements.namedItem(name);
    if (typeof value === "string" && (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) {
      values[name] = field.value || value;
    } else if (typeof value === "boolean" && field instanceof HTMLInputElement) {
      values[name] = field.checked;
    } else if (Array.isArray(value)) {
      const boxes = [...form.querySelectorAll<HTMLInputElement>("input[type=checkbox]")].filter((box) => box.name === name);
      if (boxes.length) values[name] = boxes.filter((box) => box.checked).map((box) => box.value);
    }
  }
  return values as DefaultValues<Values>;
}

/** A form that is checked while someone fills it in, sent to a Server Action, and says clearly what happened. */
export function ActionForm<Values extends FieldValues, Data = undefined>({
  schema,
  defaults,
  action,
  onDone,
  thanks,
  submit,
  submitLook = "main",
  clear,
  className,
  children,
  aside,
  footerClass,
}: ActionFormProps<Values, Data>) {
  const id = useId();
  const [initial] = useState(() => typedAlready(id, defaults));
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial, mode: "onTouched" });
  const { forms } = useText();
  const say = useErrorText();
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState<string>();
  const opened = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLDivElement>(null);

  useEffect(() => {
    opened.current = performance.now();
  }, []);

  useEffect(() => {
    if (problem || (thanks && status === "sent")) message.current?.focus();
  }, [problem, status, thanks]);

  const submitValues = async (values: Values) => {
    if (status === "sending") return;
    setStatus("sending");
    setProblem(undefined);
    try {
      const result = await action(values, { homepage: honeypot.current?.value ?? "", elapsed: performance.now() - opened.current });
      // An action that sends the visitor to another page gives no answer.
      if (!result) return;
      if (result.ok) {
        setStatus("sent");
        form.reset(clear ? defaults : values);
        onDone?.(result.data as Data);
        return;
      }
      const fields = Object.entries(result.fields ?? {});
      fields.forEach(([name, key], i) => form.setError(name as Path<Values>, { message: key }, { shouldFocus: i === 0 }));
      if (result.error || !fields.length) setProblem(result.error ?? "failed");
      setStatus("idle");
    } catch {
      setProblem(forms.failed);
      setStatus("idle");
    }
  };
  // Made when the form is sent, not while it is drawn, because it reads refs and the clock.
  const send = (event: SyntheticEvent<HTMLFormElement>) => form.handleSubmit(submitValues, () => setProblem(undefined))(event);

  if (thanks && status === "sent") {
    return (
      <div ref={message} tabIndex={-1} role="status" className="rounded-brand bg-leaf-wash p-6 text-lead">
        {thanks}
      </div>
    );
  }

  return (
    <FormProvider {...form}>
      <form id={id} method="post" onSubmit={send} noValidate aria-busy={status === "sending"} className={cn("space-y-6", className)}>
        {children}
        {/* People never see or reach this field, so anything in it comes from a program. */}
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label>
            Leave this empty
            <input ref={honeypot} name="homepage" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        {problem && (
          <div ref={message} tabIndex={-1} role="alert" className="rounded-brand border border-madder/40 bg-madder-wash px-4 py-3">
            {say(problem)}
          </div>
        )}
        <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", footerClass)}>
          <Button type="submit" look={submitLook} aria-disabled={status === "sending"}>
            {status === "sending" ? forms.working : submit}
          </Button>
          {aside}
        </div>
      </form>
    </FormProvider>
  );
}
