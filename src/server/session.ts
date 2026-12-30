import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { MEMBER_COOKIE } from "@/components/site/member-flag";
import { dataMode, db } from "@/data";
import type { Pillar, Role } from "@/data/lists";
import type { Learner } from "@/data/schema";
import { defaultLang, isLang, localPath, type Lang } from "@/i18n/config";
import { hasSecrets, keyFor } from "./secrets";

/**
 * Who is logged in. The browser holds a signed cookie with an id and a version number, nothing else.
 * Every page, action and address with private content asks here, on the server.
 */
export const SESSION_COOKIE = "itvidya_session";
const DAYS = 60;

/** What pages may know about the person who is logged in. The locked password never leaves the server code. */
export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  person: string;
  interests: Pillar[];
  /** Slugs of saved articles, newest first. */
  saved: string[];
  joinedAt: string;
  lastSeen: string | null;
}

export const savedList = (text: string): string[] => text.split("\n").filter(Boolean);

export const toMember = (row: Learner): Member => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role ?? "Learner",
  person: row.person ?? "",
  interests: row.interests,
  saved: savedList(row.saved),
  joinedAt: row.createdAt,
  lastSeen: row.lastSeen,
});

const key = () => keyFor("APP_SECRET", "sessions");

export async function startSession(learner: Learner) {
  const maxAge = DAYS * 24 * 60 * 60;
  const token = await new SignJWT({ v: learner.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(learner.id)
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(key());
  const jar = await cookies();
  const common = { path: "/", sameSite: "lax", secure: dataMode() !== "local", maxAge } as const;
  jar.set(SESSION_COOKIE, token, { ...common, httpOnly: true });
  // Only tells ready-made pages which menu to show. It opens nothing.
  jar.set(MEMBER_COOKIE, learner.role === "Administrator" ? "admin" : "learner", common);
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(MEMBER_COOKIE);
}

/** Accounts read a moment ago, so that a page does not have to ask Notion each time. */
const REMEMBER_MS = 30_000;
const known = new Map<string, { row: Learner | null; at: number }>();

/** Call this after every change to an account, so that the next page shows it. */
export function rememberLearner(row: Learner) {
  if (known.size > 2000) known.clear();
  known.set(row.id, { row, at: Date.now() });
}
export const forgetLearner = (id: string) => known.delete(id);

async function readLearner(id: string, fresh: boolean): Promise<Learner | null> {
  const recent = known.get(id);
  if (!fresh && recent && Date.now() - recent.at < REMEMBER_MS) return recent.row;
  const row = await (await db()).learners.get(id);
  known.set(id, { row, at: Date.now() });
  return row;
}

/** The whole row of the person who is logged in. For server code only: it holds the locked password. */
export const currentRow = cache(async (fresh = false): Promise<Learner | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !hasSecrets()) return null;
  // Checking whether the cookie has expired needs the real time of this request.
  await io();
  let id: string | undefined;
  let version: unknown;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    id = payload.sub;
    version = payload.v;
  } catch {
    return null;
  }
  const row = id ? await readLearner(id, fresh) : null;
  // A new password raises the version, which ends every older session.
  return row && row.status === "Active" && (row.sessionVersion ?? 0) === version ? row : null;
});

export async function currentMember(): Promise<Member | null> {
  const row = await currentRow();
  return row && toMember(row);
}

export const loginPath = (lang: Lang, next: string) => `${localPath(lang, "/login")}?next=${encodeURIComponent(next)}`;

/** For pages that need an account. Visitors are sent to log in, and then come back. */
export async function requireMember(lang: Lang, next: string): Promise<Member> {
  const member = await currentMember();
  if (!member) redirect(loginPath(lang, next));
  return member;
}

/** For the administration. The role is always read fresh, so taking it away works at once. */
export async function currentAdmin(): Promise<Member | null> {
  const row = await currentRow(true);
  return row?.role === "Administrator" ? toMember(row) : null;
}

export async function requireAdmin(): Promise<Member> {
  const admin = await currentAdmin();
  if (admin) return admin;
  if (await currentRow(true)) notFound();
  redirect(loginPath(defaultLang, "/admin"));
}

/** Only addresses inside the site are followed after logging in. */
export function safeNext(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.length > 500) return fallback;
  return value;
}

/** Server Actions do not know the language of the page, so forms send it along. */
export const toLang = (value: unknown): Lang => (isLang(value) ? value : defaultLang);
