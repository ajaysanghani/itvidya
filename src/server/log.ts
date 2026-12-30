import "server-only";

/**
 * One line of JSON for each thing worth knowing, for the logs on Vercel. Never pass names, email
 * addresses, journal text or secrets.
 */
type Details = Record<string, string | number | boolean | null | undefined>;

const write = (level: "info" | "warn" | "error", event: string, details: Details = {}) =>
  console[level](JSON.stringify({ level, event, ...details }));

export const log = {
  info: (event: string, details?: Details) => write("info", event, details),
  warn: (event: string, details?: Details) => write("warn", event, details),
  error: (event: string, error: unknown, details?: Details) =>
    write("error", event, { ...details, message: error instanceof Error ? error.message : String(error) }),
};
