import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { lock, unlock } from "./crypto";
import { keyFor } from "./secrets";

/**
 * Passwords are hashed with scrypt, and the hash is then locked with a key that is not in Notion.
 * Someone who could read the whole Notion workspace still could not begin to guess a password.
 *
 * The lock also holds the email address. So nobody who can edit the Learners table can get into
 * another person's account, and to their journal, by copying a password they know into that row or
 * by changing the address and asking for a new password.
 */

/** 2^15, 8 and 3: one of the settings that OWASP recommends. It takes about a tenth of a second. */
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const LENGTH = 32;

const derive = (password: string, salt: Buffer, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, LENGTH, options, (error, key) => (error ? reject(error) : resolve(key))),
  );

const placeOf = (email: string) => `password|${email.trim().toLowerCase()}`;
const key = () => keyFor("APP_SECRET", "passwords");

/** Whether a stored password belongs to this address, as it did when it was saved. */
export const belongsTo = (stored: string, email: string): boolean => unlock(key(), stored, placeOf(email)) !== null;

export async function hashPassword(password: string, email: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, COST);
  return lock(key(), ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64url"), hash.toString("base64url")].join("$"), placeOf(email));
}

/** `stored` is null when there is no such account. The work is done all the same, so the time taken tells nothing. */
export async function checkPassword(password: string, stored: string | null, email: string): Promise<boolean> {
  const opened = stored ? unlock(key(), stored, placeOf(email)) : null;
  const [scheme, N, r, p, salt, hash] = opened?.split("$") ?? [];
  if (scheme !== "scrypt" || !hash) {
    await derive(password, Buffer.alloc(16), COST);
    return false;
  }
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), { N: Number(N), r: Number(r), p: Number(p), maxmem: COST.maxmem });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
