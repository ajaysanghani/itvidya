import type { Field, Fields, Query, Row, StoredFile, Values } from "../fields";

/** Turns values into Notion's shapes and back. */

/** Notion allows 2,000 characters in each piece of text, and 100 pieces. */
const PIECE = 2000;
const PIECES = 100;

export function richText(value: string) {
  const pieces: string[] = [];
  for (let start = 0; start < value.length; ) {
    let end = Math.min(start + PIECE, value.length);
    // Never cut an emoji or other surrogate pair in half.
    if (end < value.length && /[\uD800-\uDBFF]/.test(value[end - 1])) end -= 1;
    pieces.push(value.slice(start, end));
    start = end;
  }
  if (pieces.length > PIECES) throw new Error(`This text is too long for a Notion column: ${value.length} characters.`);
  return pieces.map((content) => ({ type: "text", text: { content } }));
}

export function toProperty(field: Field, value: unknown): object {
  switch (field.kind) {
    case "title":
      return { title: richText(String(value ?? "")) };
    case "text":
      return { rich_text: richText(String(value ?? "")) };
    case "number":
      return { number: value ?? null };
    case "select":
      return { select: value ? { name: value } : null };
    case "multiSelect":
      return { multi_select: (value as string[]).map((name) => ({ name })) };
    case "checkbox":
      return { checkbox: Boolean(value) };
    case "date":
      return { date: value ? { start: value } : null };
    case "email":
      return { email: value || null };
    case "phone":
      return { phone_number: value || null };
    case "url":
      return { url: value || null };
    case "relation":
      return { relation: (value as string[]).map((id) => ({ id })) };
    case "files":
      return {
        files: (value as StoredFile[]).map(({ name, url, expires, uploadId }) =>
          uploadId
            ? { name, type: "file_upload", file_upload: { id: uploadId } }
            : expires
              ? // Kept by Notion. Sending it back as it was read keeps it in the list.
                { name, type: "file", file: { url, expiry_time: expires } }
              : { name, type: "external", external: { url } },
        ),
      };
    case "createdTime":
      throw new Error(`Notion fills in "${field.column}" itself.`);
  }
}

export function toProperties<F extends Fields>(fields: F, values: Partial<Values<F>>): Record<string, object> {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => {
        if (!fields[name]) throw new Error(`There is no field called "${name}".`);
        return [fields[name].column, toProperty(fields[name], value)];
      }),
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any -- Notion's answers, read defensively */

export interface NotionPage {
  id: string;
  created_time: string;
  last_edited_time: string;
  url?: string;
  in_trash?: boolean;
  parent?: { data_source_id?: string };
  properties: Record<string, any>;
}

const plain = (items: any): string => (Array.isArray(items) ? items.map((item) => item?.plain_text ?? "").join("") : "");

function fromProperty(field: Field, property: any): unknown {
  switch (field.kind) {
    case "title":
      return plain(property?.title);
    case "text":
      return plain(property?.rich_text);
    case "number":
      return typeof property?.number === "number" ? property.number : null;
    case "select": {
      const name = property?.select?.name;
      return field.options?.includes(name) ? name : null;
    }
    case "multiSelect":
      return (property?.multi_select ?? []).map((option: any) => option.name).filter((name: string) => field.options?.includes(name));
    case "checkbox":
      return property?.checkbox === true;
    case "date":
      return property?.date?.start ?? null;
    case "email":
      return property?.email ?? "";
    case "phone":
      return property?.phone_number ?? "";
    case "url":
      return property?.url ?? "";
    case "relation":
      return (property?.relation ?? []).map((item: any) => item.id);
    case "files":
      return (property?.files ?? []).map(
        (file: any): StoredFile => ({
          name: file.name ?? "File",
          url: file.file?.url ?? file.external?.url ?? "",
          expires: file.file?.expiry_time ?? null,
        }),
      );
    case "createdTime":
      return property?.created_time ?? "";
  }
}

export function fromPage<F extends Fields>(fields: F, page: NotionPage): Row<F> {
  const values = Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [name, fromProperty(field, page.properties[field.column])]),
  );
  return {
    ...(values as Values<F>),
    id: page.id,
    createdAt: page.created_time,
    updatedAt: page.last_edited_time,
    link: page.url ?? "",
  };
}

function toCondition(field: Field, condition: any): object[] {
  const property = field.column;
  if (condition !== null && typeof condition === "object") {
    if (Array.isArray(condition.in)) {
      return [{ or: condition.in.flatMap((value: unknown) => toCondition(field, value)) }];
    }
    if (typeof condition.contains === "string") {
      return [{ property, [field.kind === "text" ? "rich_text" : field.kind]: { contains: condition.contains } }];
    }
    return [
      ...(condition.from ? [{ property, date: { on_or_after: condition.from } }] : []),
      ...(condition.before ? [{ property, date: { before: condition.before } }] : []),
    ];
  }
  const type = { title: "title", text: "rich_text", select: "select", multiSelect: "multi_select", phone: "phone_number" }[
    field.kind as string
  ] ?? field.kind;
  if (field.kind === "relation" || field.kind === "multiSelect") return [{ property, [type]: { contains: condition } }];
  if (condition === null || condition === "") return [{ property, [type]: { is_empty: true } }];
  return [{ property, [type]: { equals: condition } }];
}

/** The body of a query: Notion's filter and sort order. */
export function toQuery<F extends Fields>(fields: F, { where = {}, orderBy = [] }: Query<F>) {
  const conditions = Object.entries(where).flatMap(([name, condition]) =>
    condition === undefined ? [] : toCondition(fields[name], condition),
  );
  const sorts = orderBy.map(([name, direction]) => ({
    ...(name === "createdAt" ? { timestamp: "created_time" } : { property: fields[name as string].column }),
    direction: direction === "asc" ? "ascending" : "descending",
  }));
  return {
    ...(conditions.length ? { filter: conditions.length === 1 ? conditions[0] : { and: conditions } } : {}),
    ...(sorts.length ? { sorts } : {}),
  };
}

const OPTION_COLORS = ["purple", "blue", "orange", "green", "brown", "pink", "yellow", "gray", "red"];

/** The definition of a column, for creating it. `sources` gives the id of each table made so far. */
export function toColumn(field: Field, sources: Record<string, string>): object {
  const options = field.options?.map((name, i) => ({ name, color: OPTION_COLORS[i % OPTION_COLORS.length] }));
  switch (field.kind) {
    case "title":
      return { title: {} };
    case "text":
      return { rich_text: {} };
    case "number":
      return { number: { format: field.format ?? "number" } };
    case "select":
      return { select: { options } };
    case "multiSelect":
      return { multi_select: { options } };
    case "phone":
      return { phone_number: {} };
    case "createdTime":
      return { created_time: {} };
    case "relation": {
      const id = sources[field.to ?? ""];
      if (!id) throw new Error(`"${field.column}" points to "${field.to}", which does not exist yet.`);
      return { relation: { data_source_id: id, type: "single_property", single_property: {} } };
    }
    default:
      return { [field.kind]: {} };
  }
}
