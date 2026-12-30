import type { ErrorKey } from "@/i18n/en/interactive";

/** What a Server Action answers. Messages are named by their key in the dictionary. */
export type ActionResult<Data = undefined> =
  | { ok: true; data?: Data }
  | { ok: false; error?: ErrorKey | (string & {}); fields?: Record<string, ErrorKey | (string & {})> };

export const done: { ok: true } = { ok: true };
export const fail = (error: ErrorKey | (string & {}) = "failed") => ({ ok: false, error }) as const;
export const failFields = (fields: Record<string, ErrorKey | (string & {})>) => ({ ok: false, fields }) as const;
