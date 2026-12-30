import { matches, sortRows, type Fields, type Query, type Row, type Table, type TableDefinition, type Values, type Where } from "../fields";
import { tables, type TableName } from "../schema";
import { NotionClient, NotionError } from "./client";
import { fromPage, toProperties, toQuery, type NotionPage } from "./convert";

/** The platform's tables, kept in Notion. Every read and write of the site goes through here. */

export type Store = { [Name in TableName]: Table<(typeof tables)[Name]["fields"]> };

/** The code block that `npm run notion:setup` leaves on the platform page, so the site finds its tables in one request. */
export const MAP_MARKER = "itvidya-tables";

interface List<T> {
  results: T[];
  has_more: boolean;
  next_cursor: string | null;
}

interface Block {
  id: string;
  type: string;
  child_database?: { title: string };
  code?: { rich_text: { plain_text: string }[] };
}

export async function listBlocks(client: NotionClient, pageId: string): Promise<Block[]> {
  const blocks: Block[] = [];
  let cursor: string | undefined;
  do {
    const page = await client.request<List<Block>>("GET", `/v1/blocks/${pageId}/children`, {
      query: { page_size: "100", start_cursor: cursor },
    });
    blocks.push(...page.results);
    cursor = page.next_cursor ?? undefined;
  } while (cursor);
  return blocks;
}

/** Finds each table's id: from the map if there is one, otherwise by the names of the databases on the page. */
export async function findTables(client: NotionClient, pageId: string): Promise<{ ids: Record<string, string>; mapBlock?: string }> {
  const blocks = await listBlocks(client, pageId);
  for (const block of blocks) {
    const source = block.code?.rich_text.map((item) => item.plain_text).join("") ?? "";
    if (!source.includes(MAP_MARKER)) continue;
    try {
      const { [MAP_MARKER]: ids } = JSON.parse(source) as Record<string, Record<string, string>>;
      if (ids) return { ids, mapBlock: block.id };
    } catch {
      // Someone edited the block. Look the tables up by name instead.
    }
  }
  const databases = blocks.filter((block) => block.type === "child_database");
  const found = await Promise.all(
    databases.map(async ({ id, child_database }) => {
      const { data_sources } = await client.request<{ data_sources: { id: string }[] }>("GET", `/v1/databases/${id}`);
      return [child_database?.title ?? "", data_sources[0]?.id] as const;
    }),
  );
  return { ids: Object.fromEntries(found.filter(([, id]) => id)) };
}

/** How long a change made here is preferred over an older answer from a query. */
const REMEMBER_MS = 60_000;

class NotionTable<F extends Fields> implements Table<F> {
  /** Notion's queries can lag a moment behind its writes, so recent changes are remembered and merged in. */
  private recent = new Map<string, { row: Row<F> | null; at: number }>();

  constructor(
    private readonly client: NotionClient,
    private readonly definition: TableDefinition<F>,
    private readonly source: () => Promise<string>,
  ) {}

  async find(query: Query<F> = {}): Promise<Row<F>[]> {
    const { fields } = this.definition;
    const source = await this.source();
    const rows: Row<F>[] = [];
    let cursor: string | undefined;
    do {
      const size = Math.min(100, query.limit ? query.limit - rows.length : 100);
      const page = await this.client.request<List<NotionPage>>("POST", `/v1/data_sources/${source}/query`, {
        repeatable: true,
        query: { filter_properties: Object.values(fields).map((field) => field.column) },
        body: { ...toQuery(fields, query), result_type: "page", page_size: size, ...(cursor ? { start_cursor: cursor } : {}) },
      });
      rows.push(...page.results.filter((result) => !result.in_trash).map((result) => fromPage(fields, result)));
      cursor = page.has_more && (!query.limit || rows.length < query.limit) ? (page.next_cursor ?? undefined) : undefined;
    } while (cursor);

    const merged = this.merge(rows).filter((row) => matches(row, query.where));
    const sorted = sortRows(merged, query.orderBy);
    return query.limit ? sorted.slice(0, query.limit) : sorted;
  }

  async first(where: Where<F>): Promise<Row<F> | null> {
    // A few, because Notion's own match ignores capital letters and ours does not.
    return (await this.find({ where, orderBy: [["createdAt", "asc"]], limit: 5 }))[0] ?? null;
  }

  async get(id: string): Promise<Row<F> | null> {
    try {
      const [page, source] = await Promise.all([this.client.request<NotionPage>("GET", `/v1/pages/${id}`), this.source()]);
      // An id from another table, or from elsewhere in the workspace, is not one of these rows.
      if (page.in_trash || (page.parent?.data_source_id && page.parent.data_source_id !== source)) return null;
      return fromPage(this.definition.fields, page);
    } catch (error) {
      if (error instanceof NotionError && (error.status === 404 || error.status === 400)) return null;
      throw error;
    }
  }

  async insert(values: Partial<Values<F>>, body?: string): Promise<Row<F>> {
    const page = await this.client.request<NotionPage>("POST", "/v1/pages", {
      body: {
        parent: { type: "data_source_id", data_source_id: await this.source() },
        properties: toProperties(this.definition.fields, values),
        ...(body ? { markdown: body } : {}),
        notifications: { mode: "silent" },
      },
    });
    return this.remember(fromPage(this.definition.fields, page));
  }

  async update(id: string, values: Partial<Values<F>>): Promise<Row<F>> {
    const page = await this.client.request<NotionPage>("PATCH", `/v1/pages/${id}`, {
      body: { properties: toProperties(this.definition.fields, values), notifications: { mode: "silent" } },
    });
    return this.remember(fromPage(this.definition.fields, page));
  }

  async remove(id: string): Promise<void> {
    await this.client.request("PATCH", `/v1/pages/${id}`, { body: { in_trash: true } });
    this.recent.set(id, { row: null, at: Date.now() });
  }

  async readBody(id: string): Promise<string> {
    const page = await this.client.request<{ markdown: string; truncated?: boolean }>("GET", `/v1/pages/${id}/markdown`);
    if (page.truncated) console.warn(`Notion shortened the text of page ${id}. Split it into two pages.`);
    return page.markdown;
  }

  async writeBody(id: string, markdown: string): Promise<void> {
    await this.client.request("PATCH", `/v1/pages/${id}/markdown`, {
      body: { type: "replace_content", replace_content: { new_str: markdown } },
    });
  }

  private remember(row: Row<F>): Row<F> {
    this.recent.set(row.id, { row, at: Date.now() });
    return row;
  }

  private merge(rows: Row<F>[]): Row<F>[] {
    const result = new Map(rows.map((row) => [row.id, row]));
    for (const [id, { row, at }] of this.recent) {
      if (Date.now() - at > REMEMBER_MS) this.recent.delete(id);
      else if (!row) result.delete(id);
      else if ((result.get(id)?.updatedAt ?? "") <= row.updatedAt) result.set(id, row);
    }
    return [...result.values()];
  }
}

export function createStore(client: NotionClient, pageId: string): Store {
  let connection: Promise<Record<string, string>> | undefined;
  const connect = () => {
    connection ??= findTables(client, pageId).then(({ ids }) => ids);
    connection.catch(() => (connection = undefined));
    return connection;
  };

  const store = Object.fromEntries(
    Object.entries(tables).map(([name, definition]) => [
      name,
      new NotionTable(client, definition as TableDefinition, async () => {
        const id = (await connect())[definition.title];
        if (!id) throw new Error(`Notion has no table called "${definition.title}". Run: npm run notion:setup`);
        return id;
      }),
    ]),
  );
  return store as unknown as Store;
}
