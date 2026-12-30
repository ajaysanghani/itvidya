import type { Blockquote, Nodes, Paragraph, PhrasingContent, Root, RootContent } from "mdast";
import { Fragment, type ReactNode } from "react";
import { KindOfKnowledge } from "@/components/kind-of-knowledge";
import { Link } from "@/components/link";
import { KNOWLEDGE_KINDS, type KnowledgeKind } from "@/data/lists";
import { attributes, isTemporary, parseBlocks, safeUrl, type Block } from "@/lib/markdown";
import { cn } from "@/lib/utils";
import { Media } from "./media";

interface Setting {
  /** How many levels to lower the headings, so that they fit under the page's own. */
  lower: number;
  /** Where files that are kept in Notion can be fetched, without the number of the file at the end. */
  files?: string;
  /** Counts the files of the text, in the same order as listMedia(). */
  count: { value: number };
}

const text = (node: Nodes): string => ("value" in node ? node.value : "children" in node ? node.children.map(text).join("") : "");

/** The address of the next file in the text. Notion's own links stop working after an hour, so those go through our route. */
function fileUrl(url: string, setting: Setting): string {
  const index = setting.count.value++;
  return isTemporary(url) && setting.files ? `${setting.files}/${index}` : url;
}

function inline(nodes: PhrasingContent[], setting: Setting): ReactNode {
  return nodes.map((node, i) => {
    switch (node.type) {
      case "text":
        return <Fragment key={i}>{node.value}</Fragment>;
      case "strong":
        return <strong key={i}>{inline(node.children, setting)}</strong>;
      case "emphasis":
        return <em key={i}>{inline(node.children, setting)}</em>;
      case "delete":
        return <del key={i}>{inline(node.children, setting)}</del>;
      case "inlineCode":
        return <code key={i}>{node.value}</code>;
      case "break":
        return <br key={i} />;
      case "link": {
        const url = safeUrl(node.url);
        const words = inline(node.children, setting);
        if (!url) return <Fragment key={i}>{words}</Fragment>;
        return url.startsWith("/") ? (
          <Link key={i} href={url}>
            {words}
          </Link>
        ) : (
          <a key={i} href={url} {...(url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {words}
          </a>
        );
      }
      case "image": {
        const url = fileUrl(node.url, setting);
        // eslint-disable-next-line @next/next/no-img-element
        return safeUrl(url) ? <img key={i} src={url} alt={node.alt ?? ""} loading="lazy" decoding="async" /> : null;
      }
      case "html": {
        // Notion writes a few marks as tags. Line breaks and mentions mean something; the rest is only style.
        if (/^<br\s*\/?>$/i.test(node.value)) return <br key={i} />;
        const mention = /^<(?:mention|date)\b/.test(node.value) ? attributes(node.value) : undefined;
        if (mention) return <Fragment key={i}>{mention.title ?? mention.start ?? ""}</Fragment>;
        return /^<\/?[a-z][a-z-]*(?:\s[^<>]*)?\/?>$/i.test(node.value) ? null : <Fragment key={i}>{node.value}</Fragment>;
      }
      default:
        return <Fragment key={i}>{text(node)}</Fragment>;
    }
  });
}

/** "Scientific finding: …" at the start of a quote turns it into a labelled note. */
function labelled(quote: Blockquote): { kind: KnowledgeKind; children: Blockquote["children"] } | undefined {
  const [first, ...others] = quote.children;
  if (first?.type !== "paragraph") return undefined;
  const whole = text(first);
  const kind = KNOWLEDGE_KINDS.find((item) => whole.toLowerCase().startsWith(`${item.toLowerCase()}:`));
  if (!kind) return undefined;
  let skip = kind.length + 1;
  const children = first.children.flatMap((node): PhrasingContent[] => {
    if (!skip) return [node];
    const length = text(node).length;
    if (length <= skip) {
      skip -= length;
      return [];
    }
    const rest = node.type === "text" ? [{ ...node, value: node.value.slice(skip).trimStart() }] : [node];
    skip = 0;
    return rest;
  });
  return { kind, children: [{ ...first, children } satisfies Paragraph, ...others] };
}

/** A line such as "*Scientific finding*", alone under a heading, says what kind of knowledge follows. */
function kindLine(node: Paragraph): KnowledgeKind | undefined {
  const [only] = node.children;
  if (node.children.length !== 1 || only.type !== "emphasis") return undefined;
  return KNOWLEDGE_KINDS.find((kind) => kind === text(only).trim());
}

function blocks(nodes: RootContent[], setting: Setting): ReactNode {
  return nodes.map((node, i) => {
    switch (node.type) {
      case "paragraph": {
        const kind = kindLine(node);
        if (kind) {
          return (
            <p key={i} className="text-note">
              <KindOfKnowledge kind={kind} />
            </p>
          );
        }
        const [only] = node.children;
        if (node.children.length === 1 && only.type === "image") {
          const url = fileUrl(only.url, setting);
          return safeUrl(url) ? <Media key={i} kind="image" url={url} caption={only.alt ?? ""} /> : null;
        }
        return <p key={i}>{inline(node.children, setting)}</p>;
      }
      case "heading": {
        const Tag = `h${Math.min(node.depth + setting.lower, 6)}` as "h2";
        return <Tag key={i}>{inline(node.children, setting)}</Tag>;
      }
      case "list": {
        const items = node.children.map((item, j) => (
          <li key={j}>
            {item.checked !== null && item.checked !== undefined && <input type="checkbox" checked={item.checked} readOnly className="mr-2" />}
            {item.children.map((child, k) =>
              child.type === "paragraph" && !item.spread ? (
                <Fragment key={k}>{inline(child.children, setting)}</Fragment>
              ) : (
                <Fragment key={k}>{blocks([child], setting)}</Fragment>
              ),
            )}
          </li>
        ));
        return node.ordered ? (
          <ol key={i} start={node.start ?? undefined}>
            {items}
          </ol>
        ) : (
          <ul key={i}>{items}</ul>
        );
      }
      case "blockquote": {
        const note = labelled(node);
        if (!note) return <blockquote key={i}>{blocks(node.children, setting)}</blockquote>;
        return (
          <aside key={i} className="note border-y py-5">
            <p className="text-note">
              <KindOfKnowledge kind={note.kind} />
            </p>
            {blocks(note.children, setting)}
          </aside>
        );
      }
      case "code":
        return (
          <pre key={i}>
            <code>{node.value}</code>
          </pre>
        );
      case "thematicBreak":
        return <hr key={i} />;
      case "table": {
        const [head, ...rows] = node.children;
        return (
          <div key={i} className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  {head.children.map((cell, j) => (
                    <th key={j} scope="col">
                      {inline(cell.children, setting)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, j) => (
                  <tr key={j}>
                    {row.children.map((cell, k) => (
                      <td key={k}>{inline(cell.children, setting)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      case "html": {
        // Tags we know are left out; anything else is shown as the text it is.
        const words = node.value.replace(/<\/?[a-z][a-z-]*(?:\s[^<>]*)?\/?>/gi, " ").trim();
        return words ? <p key={i}>{words}</p> : null;
      }
      default:
        return null;
    }
  });
}

const tree = (root: Root, setting: Setting) => blocks(root.children, setting);

function draw(parts: Block[], setting: Setting): ReactNode {
  return parts.map((part, i) => {
    switch (part.type) {
      case "markdown":
        return <Fragment key={i}>{tree(part.tree, setting)}</Fragment>;
      case "media": {
        const url = fileUrl(part.url, setting);
        return safeUrl(url) ? <Media key={i} kind={part.kind} url={url} caption={part.caption} /> : null;
      }
      case "callout":
        return (
          <aside key={i} className="tint bg-cotton-deep p-5">
            {draw(part.children, setting)}
          </aside>
        );
      case "quote":
        return <blockquote key={i}>{draw(part.children, setting)}</blockquote>;
      case "toggle":
        return (
          <details key={i} className="border-y py-3">
            <summary className="font-semibold">{part.title.replace(/[*_`]/g, "")}</summary>
            <div className="tint mt-3">{draw(part.children, setting)}</div>
          </details>
        );
      case "columns":
        return (
          <div key={i} className="grid gap-6 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
            {part.columns.map((column, j) => (
              <div key={j} className="tint">
                {draw(column, setting)}
              </div>
            ))}
          </div>
        );
    }
  });
}

interface ProseProps {
  markdown: string;
  /** How many levels to lower the headings. */
  lower?: number;
  /** Where files that are kept in Notion can be fetched. The number of the file is added at the end. */
  files?: string;
  /** The number of the first file, when this is only a part of a longer text. */
  firstFile?: number;
  className?: string;
}

/** Draws a text from Notion or from content/. */
export function Prose({ markdown, lower = 0, files, firstFile = 0, className }: ProseProps) {
  return <div className={cn("prose", className)}>{draw(parseBlocks(markdown), { lower, files, count: { value: firstFile } })}</div>;
}
