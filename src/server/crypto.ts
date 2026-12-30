import "server-only";
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Locking and signing. AES-256-GCM also notices if a locked text was changed or moved to another row. */

const VERSION = "v1";

/** Locks a text. `place` says where it belongs. It opens again only with the same key and place. */
export function lock(key: Buffer, text: string, place: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`${VERSION}|${place}`));
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [VERSION, iv.toString("base64url"), Buffer.concat([cipher.getAuthTag(), body]).toString("base64url")].join(".");
}

/** Opens a locked text, or answers null if it was damaged, changed or locked with another key. */
export function unlock(key: Buffer, locked: string, place: string): string | null {
  const [version, iv, rest] = locked.split(".");
  if (version !== VERSION || !iv || !rest) return null;
  try {
    const bytes = Buffer.from(rest, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"), { authTagLength: 16 });
    decipher.setAAD(Buffer.from(`${VERSION}|${place}`));
    decipher.setAuthTag(bytes.subarray(0, 16));
    return Buffer.concat([decipher.update(bytes.subarray(16)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export const sign = (key: Buffer | string, text: string | Buffer, encoding: "base64url" | "hex" = "base64url"): string =>
  createHmac("sha256", key).update(text).digest(encoding);

/** Compares two secrets without giving away, by the time it takes, how much of them is the same. */
export function same(a: string, b: string): boolean {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}
