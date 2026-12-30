/**
 * The building blocks of a table: typed columns, rows and conditions. Nothing here knows where the
 * data is kept, so the same tables can move from Notion to a database later.
 */

export type FieldKind =
  | "title"
  | "text"
  | "number"
  | "select"
  | "multiSelect"
  | "checkbox"
  | "date"
  | "email"
  | "phone"
  | "url"
  | "relation"
  | "files"
  | "createdTime";

/** A file kept with a row. Its address may stop working at `expires`, so read the row again before using it. */
export interface StoredFile {
  name: string;
  url: string;
  expires: string | null;
  /** Set only while saving: a file that was just uploaded. */
  uploadId?: string;
}

export interface Field<Value = unknown> {
  kind: FieldKind;
  /** The column's name, as people see it in Notion. */
  column: string;
  options?: readonly string[];
  /** For relations: the title of the other table. */
  to?: string;
  format?: "rupee" | "percent";
  /** Carries the TypeScript type of the value. Never set. */
  readonly value?: Value;
}

const field = <Value>(kind: FieldKind, column: string, extra: Partial<Field> = {}) =>
  ({ kind, column, ...extra }) as Field<Value>;

export const title = (column: string) => field<string>("title", column);
export const text = (column: string) => field<string>("text", column);
export const number = (column: string, format?: Field["format"]) => field<number | null>("number", column, { format });
export const select = <const O extends readonly string[]>(column: string, options: O) =>
  field<O[number] | null>("select", column, { options });
export const multiSelect = <const O extends readonly string[]>(column: string, options: O) =>
  field<O[number][]>("multiSelect", column, { options });
export const checkbox = (column: string) => field<boolean>("checkbox", column);
/** A day ("2026-12-28") or a moment ("2026-12-28T10:00:00.000Z"). */
export const date = (column: string) => field<string | null>("date", column);
export const email = (column: string) => field<string>("email", column);
export const phone = (column: string) => field<string>("phone", column);
export const url = (column: string) => field<string>("url", column);
export const relation = (column: string, to: string) => field<string[]>("relation", column, { to });
export const files = (column: string) => field<StoredFile[]>("files", column);
/** Filled in by Notion. It is there for people who read the table. */
export const createdTime = (column: string) => field<string>("createdTime", column);

// `any` lets each table keep the exact types of its own fields.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Fields = Record<string, Field<any>>;

type ValueOf<F> = F extends Field<infer Value> ? Value : never;

export type Values<F extends Fields> = { [K in keyof F]: ValueOf<F[K]> };

export type Row<F extends Fields> = Values<F> & {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Where a person can open the row. Empty when the data is not in Notion. */
  link: string;
};

/** An exact value, one of several, part of a text, or a span of time. For lists: something the list contains. */
type Condition<Value> = [Value] extends [(infer Item)[]]
  ? Item
  : Value | { in: readonly NonNullable<Value>[] } | (Value extends string | null ? { contains: string } | { from?: string; before?: string } : never);

export type Where<F extends Fields> = { [K in keyof F]?: Condition<ValueOf<F[K]>> };

export interface Query<F extends Fields> {
  where?: Where<F>;
  orderBy?: [keyof F | "createdAt", "asc" | "desc"][];
  limit?: number;
}

export interface TableDefinition<F extends Fields = Fields> {
  title: string;
  /** Shown under the table's name in Notion. */
  description: string;
  fields: F;
}

export const defineTable = <const F extends Fields>(name: string, description: string, fields: F): TableDefinition<F> => ({
  title: name,
  description,
  fields,
});

/** One table, wherever it is kept. */
export interface Table<F extends Fields> {
  find(query?: Query<F>): Promise<Row<F>[]>;
  first(where: Where<F>): Promise<Row<F> | null>;
  get(id: string): Promise<Row<F> | null>;
  insert(values: Partial<Values<F>>, body?: string): Promise<Row<F>>;
  update(id: string, values: Partial<Values<F>>): Promise<Row<F>>;
  remove(id: string): Promise<void>;
  /** The long text inside a row, as Markdown. */
  readBody(id: string): Promise<string>;
  writeBody(id: string, markdown: string): Promise<void>;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Whether a row meets every condition. Notion filters first; this makes sure the match is exact. */
export function matches<F extends Fields>(row: Values<F>, where: Where<F> = {}): boolean {
  return Object.entries(where).every(([name, condition]) => {
    if (condition === undefined) return true;
    const value: unknown = row[name];
    if (Array.isArray(value)) return value.includes(condition);
    if (isObject(condition)) {
      if (Array.isArray(condition.in)) return condition.in.includes(value);
      if (typeof condition.contains === "string") return String(value ?? "").toLowerCase().includes(condition.contains.toLowerCase());
      const moment = typeof value === "string" && value ? Date.parse(value) : NaN;
      if (typeof condition.from === "string" && !(moment >= Date.parse(condition.from))) return false;
      if (typeof condition.before === "string" && !(moment < Date.parse(condition.before))) return false;
      return true;
    }
    return value === condition;
  });
}

/** Sorts rows as a query asks. Empty values go last, as in Notion. */
export function sortRows<F extends Fields>(rows: Row<F>[], orderBy: Query<F>["orderBy"] = []): Row<F>[] {
  if (!orderBy.length) return rows;
  return [...rows].sort((a, b) => {
    for (const [name, direction] of orderBy) {
      const x: unknown = a[name as string];
      const y: unknown = b[name as string];
      if (x === y) continue;
      if (x === null || x === undefined || x === "") return 1;
      if (y === null || y === undefined || y === "") return -1;
      const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en");
      if (order !== 0) return direction === "asc" ? order : -order;
    }
    return 0;
  });
}
