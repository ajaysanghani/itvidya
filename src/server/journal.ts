import "server-only";
import { db } from "@/data";
import type { JournalRow } from "@/data/schema";
import { lock, sign, unlock } from "./crypto";
import { keyFor } from "./secrets";
import { oneAtATime } from "./one-at-a-time";

/**
 * The private journal. An entry is locked with a key of its owner's own before it goes to Notion, and
 * the row does not say whose it is or which day it belongs to: both are scrambled. Nothing in the
 * administration imports this file, except to count rows.
 */

export interface JournalEntry {
  id: string;
  /** Slugs of the programme and the day that it was written for. */
  programme: string;
  day: string;
  /** Their names at the time of writing, in case one of them is gone later. */
  programmeName: string;
  dayName: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

type Place = Pick<JournalEntry, "programme" | "day">;
type Names = Pick<JournalEntry, "programmeName" | "dayName">;
type Content = Omit<JournalEntry, "id" | "createdAt" | "updatedAt">;

const ownerOf = (learnerId: string) => sign(keyFor("JOURNAL_KEY", "journal owner"), learnerId);
const keyOf = (learnerId: string, { programme, day }: Place) => sign(keyFor("JOURNAL_KEY", "journal place"), [learnerId, programme, day].join("|"));
const lockOf = (learnerId: string) => keyFor("JOURNAL_KEY", "journal entries", learnerId);

function open(learnerId: string, row: JournalRow): JournalEntry | null {
  const text = unlock(lockOf(learnerId), row.entry, row.key);
  if (text === null) return null;
  return { ...(JSON.parse(text) as Content), id: row.id, createdAt: row.createdAt, updatedAt: row.updatedAt };
}

/** Every entry of one learner, the newest first. */
export async function readJournal(learnerId: string): Promise<JournalEntry[]> {
  const rows = await (await db()).journal.find({ where: { owner: ownerOf(learnerId) } });
  return rows
    .map((row) => open(learnerId, row))
    .filter((entry) => entry !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function readEntry(learnerId: string, place: Place): Promise<JournalEntry | null> {
  const row = await (await db()).journal.first({ key: keyOf(learnerId, place) });
  return row && open(learnerId, row);
}

/**
 * Saves an entry. An empty one is removed. A new entry needs a programme that is open to the writer,
 * which `names` finds out: it answers null if it is not. Once an entry exists, its owner may always
 * change it. Answers whether it was saved.
 */
export function saveEntry(learnerId: string, place: Place, text: string, names: () => Promise<Names | null>): Promise<boolean> {
  const key = keyOf(learnerId, place);
  return oneAtATime(`journal|${key}`, async () => {
    const store = await db();
    const row = await store.journal.first({ key });
    if (!text.trim()) {
      if (row) await removeRow(row.id);
      return true;
    }
    const known = row && open(learnerId, row);
    const called: Names | null = known ?? (await names());
    if (!called) return false;
    const content: Content = { programme: place.programme, day: place.day, programmeName: called.programmeName, dayName: called.dayName, text };
    const entry = lock(lockOf(learnerId), JSON.stringify(content), key);
    if (row) await store.journal.update(row.id, { entry });
    else await store.journal.insert({ key, owner: ownerOf(learnerId), entry });
    return true;
  });
}

/** Removes one entry, if it belongs to this learner. */
export async function removeEntry(learnerId: string, id: string): Promise<boolean> {
  const row = await (await db()).journal.get(id);
  if (!row || row.owner !== ownerOf(learnerId)) return false;
  await removeRow(row.id);
  return true;
}

/** Emptied first, because Notion keeps removed rows in its trash for a while. */
async function removeRow(id: string) {
  const { journal } = await db();
  await journal.update(id, { entry: "" });
  await journal.remove(id);
}

export async function removeJournal(learnerId: string): Promise<void> {
  const rows = await (await db()).journal.find({ where: { owner: ownerOf(learnerId) } });
  for (const row of rows) await removeRow(row.id);
}
