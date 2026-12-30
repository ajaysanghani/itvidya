/** Reads the few lines between "---" at the top of a Markdown file: `key: value`, or a key with a "- " list. */
export type FrontMatter = Record<string, string | string[]>;

/** Reads `key: value` lines until the first line that is something else. */
export function readFields(lines: string[]): { data: FrontMatter; used: number } {
  const data: FrontMatter = {};
  let used = 0;
  let list: string[] | undefined;
  for (const line of lines) {
    const item = list && /^\s*-\s+(.+)$/.exec(line);
    const field = /^([a-zA-Z][\w-]*):(?:\s+(.*))?$/.exec(line);
    if (item && list) list.push(item[1].trim());
    else if (field) {
      const value = field[2]?.trim();
      data[field[1]] = value || (list = []);
      if (value) list = undefined;
    } else break;
    used++;
  }
  return { data, used };
}

export function parseFrontMatter(source: string): { data: FrontMatter; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) return { data: {}, body: source.trim() };
  return { data: readFields(match[1].split(/\r?\n/)).data, body: source.slice(match[0].length).trim() };
}

export const asText = (value: string | string[] | undefined): string => (Array.isArray(value) ? value.join("\n") : (value ?? ""));
export const asList = (value: string | string[] | undefined): string[] =>
  Array.isArray(value) ? value : (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
