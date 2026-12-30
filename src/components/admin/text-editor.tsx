"use client";

import { Bold, Heading, Italic, Link2, List, ListOrdered, Quote, type LucideIcon } from "lucide-react";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { Frame, useField, type FieldProps } from "@/components/forms/fields";
import { Textarea } from "@/components/ui/input";
import { KNOWLEDGE_KINDS } from "@/data/lists";
import { extensionOf, UPLOAD_KINDS } from "@/lib/admin-schemas";
import { cn } from "@/lib/utils";
import { previewText } from "@/server/actions/preview";

/** Puts text in place of what is selected. The browser remembers it, so that Undo works. */
function insert(box: HTMLTextAreaElement, text: string, start: number, end: number) {
  box.focus();
  box.setSelectionRange(start, end);
  if (document.execCommand("insertText", false, text)) return;
  box.setRangeText(text, start, end, "end");
  box.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Puts marks around the selection: **bold** */
function surround(box: HTMLTextAreaElement, before: string, after: string, sample: string) {
  const { selectionStart: start, selectionEnd: end, value } = box;
  const words = value.slice(start, end) || sample;
  insert(box, `${before}${words}${after}`, start, end);
  box.setSelectionRange(start + before.length, start + before.length + words.length);
}

/** Puts a mark before each selected line: a list, a heading or a quote. */
function begin(box: HTMLTextAreaElement, mark: (line: number) => string, sample: string) {
  const { selectionStart, selectionEnd, value } = box;
  const start = value.lastIndexOf("\n", selectionStart - 1) + 1;
  const next = value.indexOf("\n", selectionEnd);
  const end = next < 0 ? value.length : next;
  const lines = (value.slice(start, end) || sample).split("\n");
  insert(box, lines.map((line, i) => `${mark(i)}${line.replace(/^(#{1,6} |[-*] |\d+\. |> )/, "")}`).join("\n"), start, end);
}

/** Puts a block on lines of its own, below the one with the cursor. */
function below(box: HTMLTextAreaElement, block: string, select: string) {
  const { selectionEnd, value } = box;
  const next = value.indexOf("\n", selectionEnd);
  const end = next < 0 ? value.length : next;
  const before = value.slice(0, end).trim() ? "\n\n" : "";
  insert(box, `${before}${block}\n`, end, end);
  const start = end + before.length + block.indexOf(select);
  box.setSelectionRange(start, start + select.length);
}

const tools: { label: string; icon: LucideIcon; use: (box: HTMLTextAreaElement) => void }[] = [
  { label: "Heading", icon: Heading, use: (box) => begin(box, () => "### ", "Heading") },
  { label: "Bold", icon: Bold, use: (box) => surround(box, "**", "**", "bold words") },
  { label: "Italic", icon: Italic, use: (box) => surround(box, "*", "*", "words") },
  { label: "List", icon: List, use: (box) => begin(box, () => "- ", "First point") },
  { label: "Numbered list", icon: ListOrdered, use: (box) => begin(box, (i) => `${i + 1}. `, "First step") },
  { label: "Quote", icon: Quote, use: (box) => begin(box, () => "> ", "Words of someone else") },
  { label: "Link", icon: Link2, use: (box) => surround(box, "[", "](https://)", "words of the link") },
];

/** How a file stands in a text. */
function fileMarkup(name: string): { block: string; select: string } {
  const kinds = Object.entries(UPLOAD_KINDS).find(([, endings]) => (endings as readonly string[]).includes(extensionOf(name)));
  const address = `file:${encodeURIComponent(name)}`;
  if (kinds?.[0] === "picture") return { block: `![What the picture shows](${address})`, select: "What the picture shows" };
  if (kinds?.[0] === "sound") return { block: `<audio source="${address}">What it is</audio>`, select: "What it is" };
  if (kinds?.[0] === "film") return { block: `<video source="${address}">What it shows</video>`, select: "What it shows" };
  return { block: `[Open ${name}](${address})`, select: `Open ${name}` };
}

interface TextEditorProps extends FieldProps {
  rows?: number;
  /** Files of this day or article, which the text can show. */
  files?: string[];
  place?: { table: "modules" | "articles"; id: string };
}

/** A box for longer texts, with buttons for the few marks they need, and a look at the result. */
export function TextEditor({ name, label, hint, optional, className, rows = 8, files = [], place }: TextEditorProps) {
  const { id, error, initial, control } = useField({ name, hint });
  const { getValues } = useFormContext();
  const box = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState<ReactNode>();
  const [busy, start] = useTransition();
  const shown = preview !== undefined;
  const use = (work: (target: HTMLTextAreaElement) => void) => box.current && work(box.current);

  const toggle = () => {
    if (shown) return setPreview(undefined);
    start(async () => {
      const drawn = await previewText(String(getValues(name)), place).catch(() => null);
      setPreview(drawn ?? <p className="text-ink-soft">The preview could not be drawn. Please try again.</p>);
    });
  };

  const choice = "h-9 max-w-44 rounded-brand border-0 bg-transparent px-2 text-small text-ink hover:bg-indigo-wash disabled:opacity-40";
  return (
    <Frame {...{ id, label, hint, optional, error, className }}>
      <div className="rounded-brand border border-line-strong bg-paper focus-within:border-indigo">
        <div role="toolbar" aria-label="Formatting" aria-controls={id} className="flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
          {tools.map(({ label, icon: Icon, use: work }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              disabled={shown}
              onClick={() => use(work)}
              className="grid size-9 place-items-center rounded-brand hover:bg-indigo-wash hover:text-indigo disabled:opacity-40"
            >
              <Icon className="size-4.5" aria-hidden="true" />
            </button>
          ))}
          <select
            aria-label="Add a note with a kind of knowledge"
            value=""
            disabled={shown}
            onChange={(event) => {
              const kind = event.target.value;
              use((target) => below(target, `> **${kind}:** Write the note here.`, "Write the note here."));
            }}
            className={choice}
          >
            <option value="">Labelled note</option>
            {KNOWLEDGE_KINDS.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
          {files.length > 0 && (
            <select
              aria-label="Show a file here"
              value=""
              disabled={shown}
              onChange={(event) => {
                const { block, select } = fileMarkup(event.target.value);
                use((target) => below(target, block, select));
              }}
              className={choice}
            >
              <option value="">Show a file</option>
              {files.map((file) => (
                <option key={file}>{file}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            aria-pressed={shown}
            disabled={busy}
            onClick={toggle}
            className={cn("ml-auto h-9 rounded-brand px-3 text-small font-semibold text-indigo hover:bg-indigo-wash disabled:opacity-60", shown && "bg-indigo-wash")}
          >
            {shown ? "Write" : "Preview"}
          </button>
        </div>
        {shown && <div className="max-h-[36rem] overflow-y-auto px-4 py-4">{preview}</div>}
        <Textarea
          defaultValue={initial as string}
          rows={rows}
          {...control}
          ref={(node) => {
            control.ref(node);
            box.current = node;
          }}
          className={cn("field-sizing-content max-h-[70vh] border-0 text-note outline-none focus-visible:outline-none", shown && "hidden")}
          style={{ minHeight: `${rows * 1.6 + 1.25}em` }}
        />
      </div>
    </Frame>
  );
}
