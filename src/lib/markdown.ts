import type { Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

/**
 * Reads the Markdown that Notion gives us: ordinary Markdown, plus tags for the blocks that Markdown
 * does not have, such as callouts and videos. The result is a tree that components/prose draws.
 * Nothing in it is ever treated as HTML.
 */

export type MediaKind = "image" | "video" | "audio" | "pdf" | "file" | "embed" | "bookmark";

export type Block =
  | { type: "markdown"; tree: Root }
  | { type: "media"; kind: MediaKind; url: string; caption: string }
  | { type: "callout"; children: Block[] }
  | { type: "quote"; children: Block[] }
  | { type: "toggle"; title: string; children: Block[] }
  | { type: "columns"; columns: Block[][] };

const CONTAINERS = ["callout", "quote", "toggle", "columns", "column", "synced-block", "synced-block-reference", "tabs", "tab", "ul", "ol", "li", "p", "h1", "h2", "h3", "h4", "todo"];
const MEDIA: Record<string, MediaKind> = { image: "image", video: "video", audio: "audio", pdf: "pdf", file: "file", embed: "embed", bookmark: "bookmark" };

const OPEN = /^\s*<([a-z][a-z0-9-]*)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*(\/?)>/;

export function attributes(source: string): Record<string, string> {
  return Object.fromEntries([...source.matchAll(/([a-z-]+)="([^"]*)"/g)].map(([, name, value]) => [name, unescapeHtml(value)]));
}

export const unescapeHtml = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[name] ?? "");

/** Only addresses that are safe to open. */
export function safeUrl(url: string): string | undefined {
  if (/^(\/(?!\/)|#)/.test(url)) return url;
  try {
    return ["https:", "http:", "mailto:", "tel:"].includes(new URL(url).protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

const toTree = (source: string): Root =>
  fromMarkdown(source, { extensions: [gfm({ singleTilde: false })], mdastExtensions: [gfmFromMarkdown()] });

/** Removes the spaces that Notion puts in front of blocks inside a container. */
function outdent(lines: string[]): string[] {
  const filled = lines.filter((line) => line.trim());
  const shared = Math.min(...filled.map((line) => /^[\t ]*/.exec(line)![0].length));
  return Number.isFinite(shared) && shared > 0 ? lines.map((line) => line.slice(shared)) : lines;
}

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let plain: string[] = [];
  let fence = "";

  const flush = () => {
    const source = plain.join("\n").trim();
    if (source) blocks.push({ type: "markdown", tree: toTree(source) });
    plain = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark) fence = !fence ? mark : mark.startsWith(fence) ? "" : fence;
    const open = fence || mark ? null : OPEN.exec(line);
    const tag = open?.[1] ?? "";

    if (open && tag in MEDIA) {
      const { source, url } = attributes(open[2]);
      const caption = open[3] ? "" : line.slice(open[0].length).replace(new RegExp(`</${tag}>\\s*$`), "");
      const wanted = source ?? url ?? "";
      // A file of the page itself is counted even if it is missing, so that the others keep their number.
      const address = OWN_FILE.test(wanted) ? wanted : safeUrl(wanted);
      flush();
      if (address) blocks.push({ type: "media", kind: MEDIA[tag], url: address, caption: unescapeHtml(caption.trim()) });
      continue;
    }

    if (open && CONTAINERS.includes(tag)) {
      flush();
      if (open[3]) continue; // An empty paragraph.
      // Find the closing tag, counting any containers of the same kind inside.
      const inner: string[] = [];
      let depth = 1;
      let rest = line.slice(open[0].length);
      for (;;) {
        depth += [...rest.matchAll(new RegExp(`<${tag}(?=[\\s>])(?![^>]*/>)`, "g"))].length;
        const closings = [...rest.matchAll(new RegExp(`</${tag}>`, "g"))];
        if (closings.length >= depth) {
          inner.push(rest.slice(0, closings[depth - 1].index));
          const after = rest.slice(closings[depth - 1].index + tag.length + 3);
          if (after.trim()) lines.splice(i + 1, 0, after);
          break;
        }
        depth -= closings.length;
        inner.push(rest);
        if (++i >= lines.length) break;
        rest = lines[i];
      }
      blocks.push(...container(tag, outdent(inner)));
      continue;
    }
    plain.push(line);
  }
  flush();
  return blocks;
}

function container(tag: string, inner: string[]): Block[] {
  const source = inner.join("\n");
  switch (tag) {
    case "callout":
      return [{ type: "callout", children: parseBlocks(source) }];
    case "quote":
      return [{ type: "quote", children: parseBlocks(source) }];
    case "toggle": {
      const start = inner.findIndex((line) => line.trim());
      return [{ type: "toggle", title: inner[start]?.trim() ?? "", children: parseBlocks(inner.slice(start + 1).join("\n")) }];
    }
    case "columns":
      return [{ type: "columns", columns: parseColumns(source) }];
    case "h1":
    case "h2":
    case "h3":
    case "h4":
      return parseBlocks(`${"#".repeat(Number(tag[1]))} ${source.trim()}`);
    case "li":
    case "todo":
      return parseBlocks(`- ${source.trim().replace(/\n/g, "\n  ")}`);
    default:
      return parseBlocks(source);
  }
}

function parseColumns(source: string): Block[][] {
  return [...source.matchAll(/<column(?:\s[^>]*)?>([\s\S]*?)<\/column>/g)].map(([, content]) => parseBlocks(outdent(content.split("\n")).join("\n")));
}

/** Every file or picture in a text, in order. The media route uses the same order to find one again. */
export function listMedia(blocks: Block[]): string[] {
  return blocks.flatMap((block) => {
    if (block.type === "media") return [block.url];
    if (block.type === "columns") return block.columns.flatMap(listMedia);
    if (block.type !== "markdown") return listMedia(block.children);
    const found: string[] = [];
    const visit = (node: { type: string; url?: string; children?: unknown[] }) => {
      if (node.type === "image" && node.url) found.push(node.url);
      node.children?.forEach((child) => visit(child as typeof node));
    };
    visit(block.tree);
    return found;
  });
}

/** How a text names a file that was added to its page in the administration: file:diagram.png */
const OWN_FILE = /^file:[^/\s]+$/;
const ownFiles = /(\]\(|source=")file:([^)"/\s]+)/g;

const nameIn = (address: string) => {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
};

/** Gives the files that a text names their real address: `base`, and the number of the file. */
export const withFiles = (markdown: string, names: readonly string[], base: string): string =>
  markdown.replace(ownFiles, (whole, before: string, name: string) => {
    const index = names.indexOf(nameIn(name));
    return index < 0 ? whole : `${before}${base}/${index}`;
  });

/** The files that a text shows itself. The others are offered as downloads. */
export const filesIn = (markdown: string): Set<string> => new Set([...markdown.matchAll(ownFiles)].map(([, , name]) => nameIn(name)));

/** Files kept in Notion have addresses that stop working after an hour. */
export const isTemporary = (url: string) => url.startsWith("standin:") || /[?&]X-Amz-(?:Expires|Signature)=/i.test(url);

/** The first words of a text, without any marks, for descriptions. */
export function plainText(markdown: string, limit = 200): string {
  const words: string[] = [];
  const visit = (node: { type: string; value?: string; children?: unknown[] }) => {
    if ((node.type === "text" || node.type === "inlineCode") && node.value) words.push(node.value);
    node.children?.forEach((child) => visit(child as typeof node));
    if (node.type === "paragraph" || node.type === "heading") words.push(" ");
  };
  visit(toTree(markdown));
  const text = words.join("").replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit).replace(/\s+\S*$/, "")}…`;
}
