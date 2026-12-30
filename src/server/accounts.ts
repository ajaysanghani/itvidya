import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { dataMode, db } from "@/data";
import type { Learner } from "@/data/schema";
import { defaultLang, languages, openLanguages, type Lang } from "@/i18n/config";
import type { ErrorKey } from "@/i18n/en/interactive";
import type { ProfileValues, RegisterValues } from "@/lib/schemas";
import { sign } from "./crypto";
import { removeJournal } from "./journal";
import { addToNewsletter } from "./newsletter";
import { belongsTo, checkPassword, hashPassword } from "./passwords";
import { keyFor } from "./secrets";
import { forgetLearner, rememberLearner, toMember, type Member } from "./session";

/** Everything that happens to an account. Cookies and pages are left to session.ts and the actions. */

const MAX_FAILURES = 8;
const LOCK_MINUTES = 15;

type Answer = { learner: Learner; problem?: undefined } | { learner?: undefined; problem: ErrorKey };

export async function register(values: RegisterValues, lang: Lang): Promise<Answer> {
  const store = await db();
  if (await store.learners.first({ email: values.email })) return { problem: "exists" };
  // On a developer's own computer, the first person to register becomes the administrator. On the live
  // site that is never automatic: someone changes the Role column in Notion, or uses the People page.
  const isFirst = dataMode() === "local" && (await store.learners.find({ limit: 1 })).length === 0;
  const learner = await store.learners.insert({
    name: values.name,
    email: values.email,
    role: isFirst ? "Administrator" : "Learner",
    status: "Active",
    person: values.person || null,
    interests: values.interests,
    password: await hashPassword(values.password, values.email),
    sessionVersion: 1,
    failedLogins: 0,
    lastSeen: new Date().toISOString(),
    agreedOn: new Date().toISOString(),
    language: languages[lang].row,
  });
  // Notion cannot promise that an address is used only once, so the oldest account wins if two arrive together.
  const rows = await store.learners.find({ where: { email: values.email }, orderBy: [["createdAt", "asc"]] });
  if (rows.length > 1 && rows[0].id !== learner.id) {
    await store.learners.remove(learner.id);
    return { problem: "exists" };
  }
  if (values.newsletter) await addToNewsletter(values.email, "Registration", lang);
  rememberLearner(learner);
  return { learner };
}

export async function authenticate(email: string, password: string): Promise<Answer> {
  const store = await db();
  const row = await store.learners.first({ email });
  if (row?.lockedUntil && Date.parse(row.lockedUntil) > Date.now()) return { problem: "locked" };
  if (!(await checkPassword(password, row?.password || null, email)) || !row) {
    if (row) {
      const failures = (row.failedLogins ?? 0) + 1;
      const lock = failures >= MAX_FAILURES;
      await store.learners.update(row.id, {
        failedLogins: lock ? 0 : failures,
        lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
      });
    }
    return { problem: "login" };
  }
  if (row.status !== "Active") return { problem: "suspended" };
  const learner = await store.learners.update(row.id, { failedLogins: 0, lockedUntil: null, lastSeen: new Date().toISOString() });
  rememberLearner(learner);
  return { learner };
}

export async function updateProfile(id: string, { name, person, interests }: ProfileValues): Promise<void> {
  rememberLearner(await (await db()).learners.update(id, { name, person: person || null, interests }));
}

/** Sets a new password and ends every session that is open. */
async function setPassword(row: Learner, password: string): Promise<Learner> {
  const learner = await (await db()).learners.update(row.id, {
    password: await hashPassword(password, row.email),
    sessionVersion: (row.sessionVersion ?? 0) + 1,
    failedLogins: 0,
    lockedUntil: null,
  });
  rememberLearner(learner);
  return learner;
}

export async function changePassword(row: Learner, current: string, password: string): Promise<Learner | null> {
  return (await checkPassword(current, row.password, row.email)) ? setPassword(row, password) : null;
}

/* One-time links for a forgotten password */

const resetKey = () => keyFor("APP_SECRET", "password links");
/** Changes with the password, so a link works only once. */
const stamp = (row: Learner) => sign(resetKey(), `${row.password}|${row.sessionVersion ?? 0}`).slice(0, 22);

export const createResetToken = (row: Learner, hours: number): Promise<string> =>
  new SignJWT({ p: stamp(row) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(row.id)
    .setExpirationTime(`${hours}h`)
    .sign(resetKey());

/** The language in which someone registered. Emails are written in it. */
export const langOf = ({ language }: Pick<Learner, "language">): Lang =>
  openLanguages.find((lang) => languages[lang].row === language) ?? defaultLang;

export const findByEmail = async (email: string): Promise<Learner | null> => (await db()).learners.first({ email });

async function readResetToken(token: string): Promise<Learner | null> {
  try {
    const { payload } = await jwtVerify(token, resetKey(), { algorithms: ["HS256"] });
    const row = payload.sub ? await (await db()).learners.get(payload.sub) : null;
    // An address that was changed in Notion does not fit the password any more, so it opens nothing.
    return row && row.status === "Active" && payload.p === stamp(row) && belongsTo(row.password, row.email) ? row : null;
  } catch {
    return null;
  }
}

export const isResetToken = async (token: string): Promise<boolean> => (await readResetToken(token)) !== null;

export async function resetPassword(token: string, password: string): Promise<Learner | null> {
  const row = await readResetToken(token);
  return row && setPassword(row, password);
}

/** Removes a person: profile, progress and journal. What is in Notion's trash afterwards holds no name or address. */
export async function deleteAccount(row: Learner, password: string): Promise<boolean> {
  if (!(await checkPassword(password, row.password, row.email))) return false;
  const store = await db();
  await removeJournal(row.id);
  for (const enrolment of await store.enrolments.find({ where: { learner: row.id } })) {
    await store.enrolments.update(enrolment.id, { name: "Deleted account", key: "", completed: "", learner: [] });
    await store.enrolments.remove(enrolment.id);
  }
  await store.learners.update(row.id, {
    name: "Deleted account",
    email: "",
    password: "",
    saved: "",
    person: null,
    interests: [],
    status: "Suspended",
  });
  await store.learners.remove(row.id);
  forgetLearner(row.id);
  return true;
}

/** Saves an article for later, or removes it again. Answers whether it is saved now. */
export async function toggleSaved(member: Member, slug: string): Promise<boolean> {
  const store = await db();
  const row = await store.learners.get(member.id);
  if (!row) return false;
  const { saved } = toMember(row);
  const has = saved.includes(slug);
  const next = has ? saved.filter((item) => item !== slug) : [slug, ...saved].slice(0, 200);
  rememberLearner(await store.learners.update(row.id, { saved: next.join("\n") }));
  return !has;
}

/** Notes, once a day, that someone was here. The analytics page uses it to see who comes back. */
export async function noteVisit(member: Member): Promise<void> {
  const today = new Date().toISOString();
  if (member.lastSeen && member.lastSeen.slice(0, 10) === today.slice(0, 10)) return;
  rememberLearner(await (await db()).learners.update(member.id, { lastSeen: today }));
}
