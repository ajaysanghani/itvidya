import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Fetch } from "./client";

/**
 * A stand-in for Notion that runs on this computer. It answers the same requests with the same shapes
 * and is as strict as Notion's documentation, so the site and its tests run the real code without an
 * account. With a `file`, what is saved survives a restart.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- it stores whatever valid JSON the API accepts */

interface State {
  databases: Record<string, { id: string; page: string; title: string; source: string }>;
  sources: Record<string, { id: string; properties: Record<string, any> }>;
  blocks: { id: string; page: string; type: string; [key: string]: any }[];
  pages: Record<string, any>;
  bodies: Record<string, string>;
  uploads: Record<string, { name: string; type: string; data?: string }>;
}

const empty = (): State => ({ databases: {}, sources: {}, blocks: [], pages: {}, bodies: {}, uploads: {} });

class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
const invalid = (message: string) => new Refusal(400, "validation_error", message);
const missing = (what: string) => new Refusal(404, "object_not_found", `Could not find ${what}.`);

const TYPE_KEYS = ["title", "rich_text", "number", "select", "multi_select", "checkbox", "date", "email", "phone_number", "url", "relation", "files", "created_time"];
const typeOf = (value: any) => TYPE_KEYS.find((key) => value && key in value);

export interface StandIn {
  fetch: Fetch;
  /** The page that holds the tables. */
  pageId: string;
  /** Every request so far, for tests. */
  requests: { method: string; path: string }[];
  /** Everything that is stored, as text, for tests that look for secrets. */
  dump(): string;
  /** From now on the copy can only be read. */
  seal(): void;
}

export function createStandIn({ file }: { file?: string } = {}): StandIn {
  const pageId = "00000000-0000-4000-8000-000000000001";
  const state: State = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : empty();
  const requests: StandIn["requests"] = [];
  let sealed = false;

  let made = 1;
  /**
   * Without a file, every server that starts makes this copy again, in the same order. Its ids are then
   * counted and not random: the servers share one cache, so a list of articles that one of them has
   * kept must lead to the same articles on all the others.
   */
  const newId = () => (file ? randomUUID() : `00000000-0000-4000-8000-${String(++made).padStart(12, "0")}`);

  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // Written whole and then moved, so that a stopped server never leaves half a file.
    fs.writeFileSync(`${file}.new`, JSON.stringify(state));
    fs.renameSync(`${file}.new`, file);
  };

  let last = 0;
  /** Notion's times are to the minute. Here they always move forward, so tests can rely on their order. */
  const now = () => {
    last = Math.max(Date.now(), last + 1);
    return new Date(last).toISOString();
  };

  const textOf = (items: any, where: string) => {
    if (!Array.isArray(items)) throw invalid(`${where} should be an array.`);
    if (items.length > 100) throw invalid(`${where} has ${items.length} items. The limit is 100.`);
    return items.map((item) => {
      const content = item?.text?.content;
      if (typeof content !== "string") throw invalid(`${where} should hold text.`);
      if (content.length > 2000) throw invalid(`${where} has a text of ${content.length} characters. The limit is 2000.`);
      return { type: "text", text: { content }, plain_text: content };
    });
  };

  const property = (schema: any, name: string, value: any) => {
    const type = typeOf(schema)!;
    if (!value || !(type in value)) throw invalid(`${name} is expected to be ${type}.`);
    const given = value[type];
    switch (type) {
      case "title":
      case "rich_text":
        return { type, [type]: textOf(given, name) };
      case "number":
        if (given !== null && typeof given !== "number") throw invalid(`${name} should be a number.`);
        return { type, number: given };
      case "select":
        return { type, select: given ? { name: addOption(schema.select, name, given.name) } : null };
      case "multi_select":
        return { type, multi_select: given.map((option: any) => ({ name: addOption(schema.multi_select, name, option.name) })) };
      case "relation":
        if (given.length > 100) throw invalid(`${name} has more than 100 relations.`);
        for (const { id } of given) if (!state.pages[id]) throw missing(`page with ID: ${id}`);
        return { type, relation: given.map(({ id }: any) => ({ id })), has_more: false };
      case "email":
      case "phone_number":
        if (given !== null && (typeof given !== "string" || given.length === 0 || given.length > 200)) throw invalid(`${name} is not valid.`);
        return { type, [type]: given };
      case "url":
        if (given !== null && (typeof given !== "string" || given.length === 0 || given.length > 2000)) throw invalid(`${name} is not valid.`);
        return { type, url: given };
      case "date":
        if (given !== null && Number.isNaN(Date.parse(given?.start))) throw invalid(`${name} should be a date.`);
        return { type, date: given ? { start: given.start, end: null, time_zone: null } : null };
      case "checkbox":
        if (typeof given !== "boolean") throw invalid(`${name} should be true or false.`);
        return { type, checkbox: given };
      case "files":
        return {
          type,
          files: given.map((item: any) => {
            if (item.type === "file_upload") {
              const upload = state.uploads[item.file_upload.id];
              if (!upload?.data) throw invalid(`The file upload ${item.file_upload.id} has not been sent.`);
              return { name: item.name ?? upload.name, type: "file", file: { url: `standin://file/${item.file_upload.id}`, expiry_time: new Date(Date.now() + 3_600_000).toISOString() } };
            }
            if (item.type === "file") {
              // A file that is already here, sent back as it was read.
              if (!state.uploads[item.file?.url?.split("/").pop() ?? ""]?.data) throw invalid(`${name}: this file is not known.`);
              return { name: item.name, type: "file", file: { url: item.file.url, expiry_time: new Date(Date.now() + 3_600_000).toISOString() } };
            }
            if (!item.external?.url) throw invalid(`${name} should hold files.`);
            return { name: item.name, type: "external", external: { url: item.external.url } };
          }),
        };
      default:
        throw invalid(`${name} cannot be changed.`);
    }
  };

  const addOption = (schema: any, name: string, option: string) => {
    if (!option || option.includes(",")) throw invalid(`${name}: "${option}" is not a valid option.`);
    schema.options ??= [];
    if (!schema.options.some((item: any) => item.name === option)) schema.options.push({ name: option });
    return option;
  };

  const setProperties = (page: any, source: State["sources"][string], given: Record<string, any> = {}) => {
    for (const [name, value] of Object.entries(given)) {
      if (!source.properties[name]) throw invalid(`${name} is not a property that exists.`);
      page.properties[name] = property(source.properties[name], name, value);
    }
  };

  const plain = (value: any) => (value?.title ?? value?.rich_text ?? []).map((item: any) => item.plain_text).join("");

  const passes = (page: any, filter: any, source: State["sources"][string]): boolean => {
    if (!filter) return true;
    if (filter.and) return filter.and.every((item: any) => passes(page, item, source));
    if (filter.or) return filter.or.some((item: any) => passes(page, item, source));
    const schema = source.properties[filter.property];
    if (!schema) throw invalid(`Could not find property with name or id: ${filter.property}`);
    const type = typeOf(schema)!;
    const test = filter[type];
    if (!test) throw invalid(`The filter for ${filter.property} should be of type ${type}.`);
    const value = page.properties[filter.property];
    if (type === "date") {
      const moment = value?.date?.start ? Date.parse(value.date.start) : NaN;
      if (test.is_empty) return Number.isNaN(moment);
      if (test.on_or_after) return moment >= Date.parse(test.on_or_after);
      if (test.before) return moment < Date.parse(test.before);
      return moment === Date.parse(test.equals);
    }
    if (type === "relation") return value.relation.some((item: any) => item.id === test.contains);
    if (type === "multi_select") return value.multi_select.some((item: any) => item.name === test.contains);
    const actual = type === "title" || type === "rich_text" ? plain(value) : type === "select" ? value.select?.name : value[type];
    if (test.is_empty) return actual === "" || actual === null || actual === undefined;
    if (test.contains !== undefined) return String(actual ?? "").toLowerCase().includes(String(test.contains).toLowerCase());
    // Notion compares text without regard to capital letters.
    return typeof actual === "string" ? actual.toLowerCase() === String(test.equals).toLowerCase() : actual === test.equals;
  };

  const sortable = (page: any, sort: any) => {
    if (sort.timestamp) return page[sort.timestamp];
    const value = page.properties[sort.property];
    const type = typeOf(value);
    if (type === "title" || type === "rich_text") return plain(value).toLowerCase();
    if (type === "select") return value.select?.name;
    if (type === "date") return value.date?.start;
    return type ? value[type] : undefined;
  };

  const blank = (properties: Record<string, any>, created: string) =>
    Object.fromEntries(
      Object.entries(properties).map(([name, schema]) => {
        const type = typeOf(schema)!;
        const lists = ["title", "rich_text", "multi_select", "relation", "files"];
        return [name, { type, [type]: lists.includes(type) ? [] : type === "checkbox" ? false : type === "created_time" ? created : null }];
      }),
    );

  const pageOf = (id: string) => {
    const page = state.pages[id];
    if (!page) throw missing(`page with ID: ${id}`);
    return page;
  };

  const answer = (method: string, url: URL, body: any, form?: FormData): any => {
    const parts = url.pathname.split("/").filter(Boolean).slice(1);
    const [kind, id, action] = parts;
    const route = `${method} ${kind}${id ? "/:id" : ""}${action ? `/${action}` : ""}`;
    const writes = method !== "GET" && action !== "query";
    if (writes && sealed) throw new Refusal(403, "restricted_resource", "This copy of the content can only be read.");

    switch (route) {
      case "GET users/:id":
        return { object: "user", type: "bot", name: "Stand-in", bot: { workspace_limits: { max_file_upload_size_in_bytes: 5_242_880 } } };

      case "GET blocks/:id/children":
        return { object: "list", results: state.blocks.filter((block) => block.page === id), has_more: false, next_cursor: null };

      case "PATCH blocks/:id/children": {
        const added = body.children.map((child: any) => ({
          ...child,
          id: newId(),
          page: id,
          code: child.code && { ...child.code, rich_text: textOf(child.code.rich_text, "code") },
        }));
        state.blocks.push(...added);
        return { object: "list", results: added };
      }

      case "PATCH blocks/:id": {
        const block = state.blocks.find((item) => item.id === id);
        if (!block) throw missing(`block with ID: ${id}`);
        block.code = { ...block.code, ...body.code, rich_text: textOf(body.code.rich_text, "code") };
        return block;
      }

      case "POST databases": {
        const properties = body.initial_data_source?.properties ?? {};
        for (const [name, schema] of Object.entries<any>(properties)) {
          if (!typeOf(schema)) throw invalid(`${name} has no known type.`);
          const target = schema.relation?.data_source_id;
          if (schema.relation && !state.sources[target]) throw missing(`data source with ID: ${target}`);
        }
        if (Object.values<any>(properties).filter((schema) => "title" in schema).length !== 1) throw invalid("A table needs one title.");
        const [database, source] = [newId(), newId()];
        const title = body.title[0].text.content;
        state.databases[database] = { id: database, page: body.parent.page_id, title, source };
        state.sources[source] = { id: source, properties };
        state.blocks.push({ id: database, page: body.parent.page_id, type: "child_database", child_database: { title } });
        return { object: "database", id: database, data_sources: [{ id: source, name: title }] };
      }

      case "GET databases/:id": {
        const database = state.databases[id];
        if (!database) throw missing(`database with ID: ${id}`);
        return { object: "database", id, data_sources: [{ id: database.source, name: database.title }] };
      }

      case "GET data_sources/:id":
        if (!state.sources[id]) throw missing(`data source with ID: ${id}`);
        return { object: "data_source", ...state.sources[id] };

      case "PATCH data_sources/:id": {
        const source = state.sources[id];
        if (!source) throw missing(`data source with ID: ${id}`);
        Object.assign(source.properties, body.properties);
        const added = blank(body.properties, "");
        for (const page of Object.values(state.pages)) {
          if (page.parent.data_source_id === id) page.properties = { ...structuredClone(added), ...page.properties };
        }
        return { object: "data_source", ...source };
      }

      case "POST data_sources/:id/query": {
        const source = state.sources[id];
        if (!source) throw missing(`data source with ID: ${id}`);
        const wanted = url.searchParams.getAll("filter_properties");
        for (const name of wanted) if (!source.properties[name]) throw invalid(`Could not find property with name or id: ${name}`);
        const found = Object.values(state.pages).filter(
          (page) => page.parent.data_source_id === id && !page.in_trash && passes(page, body.filter, source),
        );
        const sorts: any[] = body.sorts ?? [];
        for (const sort of sorts) if (sort.property && !source.properties[sort.property]) throw invalid(`Could not sort by ${sort.property}.`);
        found.sort((a, b) => {
          for (const sort of sorts) {
            const [x, y] = [sortable(a, sort), sortable(b, sort)];
            if (x === y) continue;
            if (x === null || x === undefined || x === "") return 1;
            if (y === null || y === undefined || y === "") return -1;
            return (x < y ? -1 : 1) * (sort.direction === "descending" ? -1 : 1);
          }
          return a.created_time < b.created_time ? 1 : -1;
        });
        const start = body.start_cursor ? Number(body.start_cursor) : 0;
        const size = body.page_size ?? 100;
        if (size < 1 || size > 100) throw invalid("page_size should be between 1 and 100.");
        const results = found.slice(start, start + size).map((page) => ({
          ...page,
          properties: Object.fromEntries(
            Object.entries<any>(page.properties).filter(([name, value]) => wanted.includes(name) || "title" in value),
          ),
        }));
        const more = start + size < found.length;
        return { object: "list", results, has_more: more, next_cursor: more ? String(start + size) : null };
      }

      case "POST pages": {
        const source = state.sources[body.parent.data_source_id];
        if (!source) throw missing(`data source with ID: ${body.parent.data_source_id}`);
        const created = now();
        const page = {
          object: "page",
          id: newId(),
          created_time: created,
          last_edited_time: created,
          in_trash: false,
          url: "",
          parent: { type: "data_source_id", data_source_id: source.id },
          properties: blank(source.properties, created),
        };
        setProperties(page, source, body.properties);
        state.pages[page.id] = page;
        state.bodies[page.id] = body.markdown ?? "";
        return page;
      }

      case "GET pages/:id":
        return pageOf(id);

      case "PATCH pages/:id": {
        const page = pageOf(id);
        if (page.in_trash && !("in_trash" in body)) throw invalid("Can't edit a page that is in the trash.");
        const changed = structuredClone(page);
        setProperties(changed, state.sources[page.parent.data_source_id], body.properties);
        if ("in_trash" in body) changed.in_trash = body.in_trash;
        changed.last_edited_time = now();
        state.pages[id] = changed;
        return changed;
      }

      case "GET pages/:id/markdown":
        pageOf(id);
        return { object: "page_markdown", id, markdown: state.bodies[id] ?? "", truncated: false, unknown_block_ids: [] };

      case "PATCH pages/:id/markdown": {
        const page = pageOf(id);
        if (body.type !== "replace_content") throw invalid("The stand-in can only replace the whole text.");
        state.bodies[id] = body.replace_content.new_str;
        page.last_edited_time = now();
        return { object: "page_markdown", id, markdown: state.bodies[id], truncated: false, unknown_block_ids: [] };
      }

      case "POST file_uploads": {
        const upload = newId();
        state.uploads[upload] = { name: body?.filename ?? "file", type: body?.content_type ?? "application/octet-stream" };
        return { object: "file_upload", id: upload, status: "pending" };
      }

      case "POST file_uploads/:id/send":
        if (!state.uploads[id]) throw missing(`file upload with ID: ${id}`);
        if (!form?.get("file")) throw invalid("The request has no file.");
        return { object: "file_upload", id, status: "uploaded" };

      default:
        throw new Refusal(400, "invalid_request_url", `The stand-in does not know ${route}.`);
    }
  };

  const handle: Fetch = async (input, init = {}) => {
    const url = new URL(input);
    if (url.protocol === "standin:") {
      const upload = state.uploads[url.pathname.split("/").pop() ?? ""];
      return upload?.data
        ? new Response(Buffer.from(upload.data, "base64"), { headers: { "Content-Type": upload.type } })
        : new Response(null, { status: 404 });
    }
    const method = init.method ?? "GET";
    requests.push({ method, path: url.pathname });
    try {
      const form = init.body instanceof FormData ? init.body : undefined;
      const body = typeof init.body === "string" ? JSON.parse(init.body) : {};
      const result = answer(method, url, body, form);
      const sent = form?.get("file");
      if (sent instanceof Blob) {
        const upload = state.uploads[url.pathname.split("/")[3]];
        upload.data = Buffer.from(await sent.arrayBuffer()).toString("base64");
        upload.type = sent.type || upload.type;
      }
      if (method !== "GET" && !url.pathname.endsWith("/query")) save();
      return Response.json(structuredClone(result));
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return Response.json({ object: "error", status: error.status, code: error.code, message: error.message }, { status: error.status });
    }
  };

  return {
    fetch: handle,
    pageId,
    requests,
    dump: () => JSON.stringify(state),
    seal: () => {
      sealed = true;
    },
  };
}
