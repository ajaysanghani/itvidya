import "server-only";
import { randomBytes } from "node:crypto";
import { acceptsChanges, db } from "@/data";
import { dayInIndia } from "@/lib/format";
import { log } from "./log";
import { oneAtATime } from "./one-at-a-time";

/**
 * Counts visits and page views without cookies and without anything about the visitor. Each server
 * keeps one row for each day in the Daily numbers table, and writes to it at most once a minute, so
 * the numbers are a good estimate and not an exact count.
 */
const SAVE_EVERY_MS = 60_000;

interface Counter {
  day: string;
  row?: string;
  visits: number;
  pageViews: number;
  programmes: Map<string, number>;
  savedAt: number;
}

const server = randomBytes(3).toString("hex");
let counter: Counter | undefined;

export function countView({ visit, programme }: { visit: boolean; programme?: string }) {
  const day = dayInIndia();
  if (counter && counter.day !== day) {
    const yesterday = counter;
    counter = undefined;
    void save(yesterday);
  }
  counter ??= { day, visits: 0, pageViews: 0, programmes: new Map(), savedAt: 0 };
  counter.pageViews++;
  if (visit) counter.visits++;
  if (programme) counter.programmes.set(programme, (counter.programmes.get(programme) ?? 0) + 1);
}

/** Called after an answer has been sent. */
export async function saveVisits(now = false) {
  if (counter && (now || Date.now() - counter.savedAt >= SAVE_EVERY_MS)) await save(counter);
}

function save(counter: Counter): Promise<void> {
  if (!acceptsChanges()) return Promise.resolve();
  counter.savedAt = Date.now();
  return oneAtATime("visits", async () => {
    try {
      const { dailyNumbers } = await db();
      const values = {
        visits: counter.visits,
        pageViews: counter.pageViews,
        programmeViews: [...counter.programmes].map(([slug, count]) => `${slug} ${count}`).join("\n"),
      };
      if (counter.row) await dailyNumbers.update(counter.row, values);
      else counter.row = (await dailyNumbers.insert({ name: `${counter.day}, server ${server}`, day: counter.day, ...values })).id;
    } catch (error) {
      log.error("visits.save", error);
    }
  });
}
