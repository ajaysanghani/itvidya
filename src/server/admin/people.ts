import "server-only";
import { db } from "@/data";
import type { Role } from "@/data/lists";
import type { Learner, Payment } from "@/data/schema";
import { defaultLang, type Lang } from "@/i18n/config";
import { createResetToken, langOf } from "../accounts";
import { findProgramme, getCatalogue, type ProgrammeInfo } from "../catalogue";
import { listEnrolments, open, progressOf, setStatus, type Enrolment } from "../enrolments";
import { canSendMail, mails } from "../mail";
import { rememberLearner } from "../session";
import type { Saved } from "./content";

/**
 * Accounts, as an administrator sees them. The locked password never leaves this file, and there is
 * nothing here about journals: administrators cannot see who writes, or how much.
 */

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  suspended: boolean;
  describes: string;
  interests: string[];
  joined: string;
  lastSeen: string | null;
  link: string;
}

const toPerson = (row: Learner): Person => ({
  id: row.id,
  name: row.name || "No name",
  email: row.email,
  role: row.role ?? "Learner",
  suspended: row.status !== "Active",
  describes: row.person ?? "",
  interests: row.interests,
  joined: row.createdAt,
  lastSeen: row.lastSeen,
  link: row.link,
});

/** How many are shown at once. Someone further down is found by name or address. */
export const PEOPLE_SHOWN = 100;

export async function listPeople({ search = "", role }: { search?: string; role?: Role }): Promise<Person[]> {
  const { learners } = await db();
  const find = (where: Parameters<typeof learners.find>[0]) => learners.find({ orderBy: [["createdAt", "desc"]], limit: PEOPLE_SHOWN, ...where });
  const filter = role ? { role } : {};
  const words = search.trim().slice(0, 100);
  const rows = words
    ? (await Promise.all([find({ where: { ...filter, name: { contains: words } } }), find({ where: { ...filter, email: { contains: words } } })])).flat()
    : await find({ where: filter });
  return [...new Map(rows.map((row) => [row.id, row])).values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toPerson);
}

export interface PersonDetails {
  person: Person;
  enrolments: { enrolment: Enrolment; name: string; days: number; done: number }[];
  payments: Payment[];
  /** Programmes that can still be given. */
  others: { slug: string; name: string }[];
}

export async function getPerson(id: string): Promise<PersonDetails | null> {
  const store = await db();
  const row = await store.learners.get(id);
  if (!row) return null;
  const [enrolments, payments, { programmes }] = await Promise.all([
    listEnrolments(id),
    store.payments.find({ where: { learner: id }, orderBy: [["createdAt", "desc"]] }),
    getCatalogue(defaultLang),
  ]);
  const taken = new Set(enrolments.filter((item) => item.status === "Active" || item.status === "Completed").map((item) => item.programme));
  return {
    person: toPerson(row),
    payments,
    enrolments: enrolments.map((enrolment) => {
      const programme = programmes.find((item) => item.slug === enrolment.programme);
      const progress = programme && progressOf(enrolment, programme);
      return { enrolment, name: programme?.name ?? enrolment.programme, days: progress?.total ?? 0, done: progress?.done.size ?? enrolment.done.size };
    }),
    others: programmes.filter((programme) => !taken.has(programme.slug)).map(({ slug, name }) => ({ slug, name })),
  };
}

const problem = (message: string): Saved => ({ problems: { form: message } });
const gone = problem("This account is no longer there.");

/** An administrator cannot take away their own access, so that there is always one left. */
export async function setRole(id: string, role: Role, by: string): Promise<Saved> {
  if (id === by) return problem("You cannot change your own role. Ask another administrator.");
  const { learners } = await db();
  if (!(await learners.get(id))) return gone;
  rememberLearner(await learners.update(id, { role }));
  return { id };
}

/** Pausing an account ends every session of it at once. Nothing is deleted. */
export async function setSuspended(id: string, suspended: boolean, by: string): Promise<Saved> {
  if (id === by) return problem("You cannot pause your own account.");
  const { learners } = await db();
  const row = await learners.get(id);
  if (!row) return gone;
  const values = suspended ? ({ status: "Suspended", sessionVersion: (row.sessionVersion ?? 0) + 1 } as const) : ({ status: "Active", failedLogins: 0, lockedUntil: null } as const);
  rememberLearner(await learners.update(id, values));
  return { id };
}

/**
 * Sends a link for a new password to the person's own address. The administrator never sees the link,
 * because whoever has it could open the account, and the journal in it.
 */
export async function sendPasswordLink(id: string): Promise<Saved> {
  const row = await (await db()).learners.get(id);
  if (!row) return gone;
  if (row.status !== "Active") return problem("This account is paused. Open it again first.");
  if (!canSendMail()) return problem("Email is not set up yet. The Setup page says how.");
  const sent = await mails.reset(row.email, row.name, await createResetToken(row, 24), langOf(row), true);
  return sent ? { id } : problem("The email could not be sent. Please try again in a few minutes.");
}

/** Opens a programme for someone without a payment. */
export async function giveProgramme(id: string, slug: string): Promise<Saved & { programme?: ProgrammeInfo; learner?: Pick<Learner, "name" | "email">; lang?: Lang }> {
  const row = await (await db()).learners.get(id);
  const programme = await findProgramme(defaultLang, slug);
  if (!row || !programme) return gone;
  await open({ id, name: row.name }, programme, "Given");
  return { id, programme, learner: { name: row.name, email: row.email }, lang: langOf(row) };
}

/** Closes an enrolment, or opens it again. Progress is kept either way. */
export async function setEnrolmentOpen(id: string, isOpen: boolean): Promise<Saved> {
  const { enrolments } = await db();
  const row = await enrolments.get(id);
  if (!row) return problem("This enrolment is no longer there.");
  // One that was closed after a payment keeps how it began.
  const enrolment = isOpen ? await setStatus(id, "Active", row.how ?? "Given") : await setStatus(id, "Cancelled");
  return enrolment ? { id } : problem("This enrolment is no longer there.");
}
