import "server-only";
import { headers } from "next/headers";
import type { Sent } from "@/components/forms/action-form";
import { dataMode } from "@/data";
import { sign } from "./crypto";
import { keyFor } from "./secrets";

/** Simple protection against programs that fill in forms, and against guessing. */

/** Forms sent sooner than this after the page opened were not filled in by a person. */
const MIN_FILL_MS = 2500;

/** A filled trap field, or a form that was sent too fast. It gets a friendly answer, and nothing is saved. */
export const looksAutomatic = (sent: Partial<Sent> | undefined): boolean =>
  Boolean(sent?.homepage) || typeof sent?.elapsed !== "number" || sent.elapsed < MIN_FILL_MS;

const tries = new Map<string, number[]>();

/**
 * Counts how often one connection does something, on this server. The address itself is not kept,
 * only a scrambled form of it, and only for as long as the limit lasts.
 */
export async function tooMany(what: string, limit: number, minutes: number): Promise<boolean> {
  const list = await headers();
  const address = list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
  const id = `${what}|${sign(keyFor("APP_SECRET", "rate limit"), address)}`;
  const now = Date.now();
  const recent = (tries.get(id) ?? []).filter((at) => at > now - minutes * 60_000);
  recent.push(now);
  tries.set(id, recent);
  if (tries.size > 5000) {
    for (const [key, times] of tries) if (times.at(-1)! < now - 60 * 60_000) tries.delete(key);
  }
  // On a developer's computer every test comes from the same address.
  return recent.length > (dataMode() === "local" ? limit * 50 : limit);
}
