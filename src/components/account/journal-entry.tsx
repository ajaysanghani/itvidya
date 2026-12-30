"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { JournalBox } from "@/components/lesson/journal-box";
import { useErrorText } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Confirm } from "@/components/ui/confirm";
import { useText } from "@/i18n/client";
import { deleteJournalEntry } from "@/server/actions/learning";

export interface EntryProps {
  id: string;
  programme: string;
  day: string;
  dayName: string;
  /** The address of the day, if the programme is still open to the writer. */
  href?: string;
  /** Ready-made texts, such as "Written on 28 December 2026". */
  dates: string;
  text: string;
}

export function JournalEntry({ id, programme, day, dayName, href, dates, text: before }: EntryProps) {
  const { journal } = useText();
  const say = useErrorText();
  const router = useRouter();
  const [text, setText] = useState(before);
  const [editing, setEditing] = useState(false);
  const [busy, start] = useTransition();

  const remove = () =>
    start(async () => {
      const result = await deleteJournalEntry(id).catch(() => ({ ok: false, error: "failed" }) as const);
      if (result.ok) router.refresh();
      else toast.error(say(result.error));
    });

  return (
    <article className="py-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-title-s">
          {href ? (
            <Link href={href} className="hover:text-indigo hover:underline">
              {dayName}
            </Link>
          ) : (
            dayName
          )}
        </h3>
        <p className="text-note text-ink-soft">{dates}</p>
      </div>
      {editing ? <JournalBox programme={programme} day={day} text={text} onSaved={setText} /> : <p className="mt-3 max-w-[42rem] whitespace-pre-line">{text}</p>}
      <div className="no-print mt-4 -ml-3.5 flex gap-1">
        <Button look="quiet" size="small" onClick={() => setEditing(!editing)}>
          {editing ? journal.close : journal.edit}
        </Button>
        <Confirm title={journal.delete} body={journal.deleteAsk} yes={journal.delete} no={journal.cancel} onYes={remove}>
          <Button look="quiet" size="small" className="text-madder hover:bg-madder-wash" disabled={busy}>
            {journal.delete}
          </Button>
        </Confirm>
      </div>
    </article>
  );
}
