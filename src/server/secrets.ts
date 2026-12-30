import "server-only";
import { hkdfSync, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { dataMode } from "@/data";

/**
 * The two secrets of the platform.
 *
 * APP_SECRET protects sessions, passwords and one-time links. If it changes, everyone has to log in
 * again and set a new password.
 * JOURNAL_KEY locks the journals. It must never change: without it, no entry can ever be read again.
 *
 * On a developer's computer they are made up once and kept in .local/secrets.json.
 */
export type SecretName = "APP_SECRET" | "JOURNAL_KEY";

const localFile = () => path.join(/*turbopackIgnore: true*/ process.cwd(), ".local", "secrets.json");

function localSecret(name: SecretName): string {
  const file = localFile();
  const saved = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Partial<Record<SecretName, string>>) : {};
  if (saved[name]) return saved[name];
  const value = randomBytes(32).toString("base64url");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...saved, [name]: value }, null, 2));
  return value;
}

function secret(name: SecretName): string {
  const value = process.env[name]?.trim();
  if (value) {
    if (value.length < 32) throw new Error(`${name} is too short. Use at least 32 random characters. See docs/SETUP.md.`);
    return value;
  }
  if (dataMode() === "local") return localSecret(name);
  throw new Error(`${name} is not set. See docs/SETUP.md.`);
}

export const hasSecrets = () => dataMode() === "local" || Boolean(process.env.APP_SECRET?.trim() && process.env.JOURNAL_KEY?.trim());

const keys = new Map<string, Buffer>();

/** A separate key for each purpose, so that something made for one can never be used for another. */
export function keyFor(name: SecretName, purpose: string, owner = ""): Buffer {
  const id = `${name}|${purpose}|${owner}`;
  const known = keys.get(id);
  if (known) return known;
  const key = Buffer.from(hkdfSync("sha256", secret(name), owner, `itvidya ${purpose}`, 32));
  if (keys.size > 500) keys.clear();
  keys.set(id, key);
  return key;
}
