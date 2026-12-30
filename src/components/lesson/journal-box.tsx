"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useErrorText } from "@/components/forms/fields";
import { useLang, useText } from "@/i18n/client";
import { JOURNAL_LIMIT } from "@/lib/schemas";
import { saveJournal } from "@/server/actions/learning";

/** How long after the last key an entry is saved. Every save is a request to Notion, so it is not too eager. */
const PAUSE_MS = 3000;

interface JournalBoxProps {
  programme: string;
  day: string;
  text: string;
  rows?: number;
  /** Called after each save, with what was saved. */
  onSaved?: (text: string) => void;
}

/** A place to write. It saves by itself when the writer pauses, and says so. */
export function JournalBox({ programme, day, text: before, rows = 9, onSaved }: JournalBoxProps) {
  const { journal } = useText();
  const { lang } = useLang();
  const say = useErrorText();
  const id = useId();
  const [text, setText] = useState(before);
  const [state, setState] = useState<{ is: "still" | "changed" | "saving" | "saved" | "failed"; note?: string }>({ is: "still" });
  const latest = useRef(before);
  const saved = useRef(before);
  const working = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const field = useRef<HTMLTextAreaElement>(null);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (working.current || latest.current === saved.current) return;
    working.current = true;
    setState({ is: "saving" });
    // Whatever is typed meanwhile is saved in the next round.
    let problem: string | undefined;
    while (latest.current !== saved.current && problem === undefined) {
      const sending = latest.current;
      const result = await saveJournal(programme, day, sending, lang).catch(() => ({ ok: false, error: "" }) as const);
      if (result.ok) saved.current = sending;
      else problem = result.error || journal.failed;
    }
    working.current = false;
    if (problem !== undefined) return setState({ is: "failed", note: say(problem) });
    const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date());
    setState({ is: "saved", note: journal.saved(time) });
    onSaved?.(saved.current);
  }, [day, journal, lang, onSaved, programme, say]);

  const saveNow = useRef(save);
  useEffect(() => {
    saveNow.current = save;
  }, [save]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current !== saved.current) event.preventDefault();
    };
    const hide = () => {
      if (document.visibilityState === "hidden") void saveNow.current();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hide);
      // Going to another page of the site must not lose the last words.
      void saveNow.current();
    };
  }, []);

  const change = useCallback((value: string) => {
    setText(value);
    latest.current = value;
    if (!working.current) setState({ is: "changed" });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveNow.current(), PAUSE_MS);
  }, []);

  // On a slow connection someone may begin to write before this script has loaded.
  useEffect(() => {
    if (field.current && field.current.value !== latest.current) change(field.current.value);
  }, [change]);

  const changed = state.is === "changed" || state.is === "failed";
  return (
    <div className="mt-6">
      <label htmlFor={id} className="font-semibold">
        {journal.label}
      </label>
      <Textarea
        ref={field}
        id={id}
        value={text}
        rows={rows}
        maxLength={JOURNAL_LIMIT}
        placeholder={journal.placeholder}
        onChange={(event) => change(event.target.value)}
        onBlur={() => void save()}
        aria-describedby={`${id}-note`}
        className="mt-1.5"
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button look="outline" size="small" onClick={() => void save()} aria-disabled={!changed}>
          {journal.save}
        </Button>
        <p role="status" className={state.is === "failed" ? "text-note font-semibold text-madder" : "text-note text-ink-soft"}>
          {state.is === "saving" ? journal.saving : state.is === "changed" ? journal.unsaved : state.note}
        </p>
      </div>
      <p id={`${id}-note`} className="mt-3 text-note text-ink-soft">
        {journal.lead}
      </p>
    </div>
  );
}
