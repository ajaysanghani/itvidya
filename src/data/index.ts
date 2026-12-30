import "server-only";
import path from "node:path";
import { readLaunchContent, seed } from "./launch";
import { NotionClient } from "./notion/client";
import { setUpTables } from "./notion/setup";
import { createStandIn, type StandIn } from "./notion/stand-in";
import { createStore, type Store } from "./notion/store";

/**
 * Where the platform's data is.
 *
 * - "notion": a token and a page are set. This is how the live site runs.
 * - "local": the stand-in, saved in .local/. For development and tests, never on Vercel.
 * - "launch": the launch content, read-only. A site that is not connected yet still has its public
 *   pages, and says that accounts are not open.
 */
export type DataMode = "notion" | "local" | "launch";

export function dataMode(): DataMode {
  if (process.env.NOTION_PLATFORM_TOKEN?.trim() && process.env.NOTION_PLATFORM_PAGE_ID?.trim()) return "notion";
  const allowed = !process.env.VERCEL && (process.env.NODE_ENV !== "production" || process.env.LOCAL_DATA === "1");
  return allowed ? "local" : "launch";
}

/** Whether people can register, enrol and write. */
export const acceptsChanges = () => dataMode() !== "launch";

interface Connection {
  store: Store;
  client: NotionClient;
  standIn?: StandIn;
}

async function connect(): Promise<Connection> {
  const mode = dataMode();
  if (mode === "notion") {
    const client = new NotionClient({ token: process.env.NOTION_PLATFORM_TOKEN!.trim() });
    return { client, store: createStore(client, process.env.NOTION_PLATFORM_PAGE_ID!.trim()) };
  }

  const file = process.env.LOCAL_DATA_FILE ?? path.join(/*turbopackIgnore: true*/ process.cwd(), ".local", "notion.json");
  const standIn = createStandIn(mode === "local" ? { file } : {});
  const client = new NotionClient({ token: "stand-in", fetch: standIn.fetch, attempts: 1, concurrency: 50 });
  await setUpTables(client, standIn.pageId);
  const store = createStore(client, standIn.pageId);
  await seed(store, readLaunchContent(), "2026-12-28");
  if (mode === "launch") standIn.seal();
  return { client, store, standIn };
}

// Kept on globalThis, because a development server loads this file again after every change.
const holder = globalThis as { itvidyaData?: Promise<Connection> };

function connection(): Promise<Connection> {
  holder.itvidyaData ??= connect().catch((error) => {
    holder.itvidyaData = undefined;
    throw error;
  });
  return holder.itvidyaData;
}

export const db = async (): Promise<Store> => (await connection()).store;

/** For uploads and for files kept in Notion, which the tables themselves do not cover. */
export const notion = async (): Promise<NotionClient> => (await connection()).client;

/** Opens a file at an address that came from a row. */
export async function openFile(url: string): Promise<Response> {
  const { standIn } = await connection();
  if (url.startsWith("standin:")) return standIn ? standIn.fetch(url) : new Response(null, { status: 404 });
  return fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
}
