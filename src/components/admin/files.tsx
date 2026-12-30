"use client";

import { Paperclip } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Confirm } from "@/components/ui/confirm";
import { fileProblem, UPLOAD_KINDS, type UploadKind } from "@/lib/admin-schemas";
import { addFile, removeFile } from "@/server/actions/admin";
import { useAct } from "./act";

interface FilesProps {
  place: "modules" | "articles" | "contributors";
  id: string;
  /** Names, in their order. */
  files: string[];
  kinds: readonly UploadKind[];
  /** Said on the button. */
  add: string;
}

/** The files of a day, an article or a profile. Each change is saved at once. */
export function Files({ place, id, files, kinds, add }: FilesProps) {
  const { act, busy } = useAct();
  const input = useRef<HTMLInputElement>(null);
  const part = { modules: "materials", articles: "file", contributors: "photo" }[place];
  const endings = kinds.flatMap((kind) => UPLOAD_KINDS[kind] as readonly string[]);

  const choose = (file: File | undefined) => {
    if (!file) return;
    const problem = fileProblem(file, kinds);
    if (problem) {
      toast.error(problem);
      return;
    }
    const form = new FormData();
    form.set("file", file);
    act(() => addFile(place, id, form), { done: `${file.name} is added.` });
  };

  return (
    <div>
      {files.length > 0 && (
        <ul className="mb-4 divide-y border-y text-note">
          {files.map((name, i) => (
            <li key={name} className="flex items-center gap-3 py-1.5">
              <a href={`/api/media/${place}/${id}/${part}/${i}`} className="min-w-0 grow truncate font-semibold text-indigo hover:underline">
                {name}
              </a>
              <Confirm title={`Remove ${name}?`} body="People will no longer be able to open it." yes="Remove" no="Cancel" onYes={() => act(() => removeFile(place, id, name), { done: `${name} is removed.` })}>
                <Button look="quiet" size="small" className="text-madder hover:bg-madder-wash" disabled={busy} aria-label={`Remove ${name}`}>
                  Remove
                </Button>
              </Confirm>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept={endings.map((ending) => `.${ending}`).join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button look="outline" size="small" aria-disabled={busy} disabled={busy} onClick={() => input.current?.click()}>
          <Paperclip aria-hidden="true" />
          {busy ? "One moment…" : add}
        </Button>
        <p className="text-small text-ink-soft">Up to 4 MB: {endings.join(", ")}</p>
      </div>
    </div>
  );
}
