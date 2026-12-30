import "server-only";
import { db } from "@/data";
import type { Enrolment as EnrolmentRow } from "@/data/schema";
import { dayInIndia } from "@/lib/format";
import type { ProgrammeInfo } from "./catalogue";
import { oneAtATime } from "./one-at-a-time";
import type { Member } from "./session";

/**
 * Who takes which programme, and how far they are. Programmes and days are remembered by their slug,
 * so that progress stays when a programme is translated.
 */

export interface Enrolment {
  id: string;
  learnerId: string;
  /** The programme's slug. */
  programme: string;
  status: NonNullable<EnrolmentRow["status"]>;
  how: EnrolmentRow["how"];
  /** The slug of each day that is done, and when. */
  done: Map<string, string>;
  lastDay: string;
  enrolledOn: string | null;
  lastActive: string | null;
  completedOn: string | null;
}

type Who = Pick<Member, "id" | "name">;
type What = Pick<ProgrammeInfo, "id" | "slug" | "name" | "days">;

const keyOf = (learnerId: string, slug: string) => `${learnerId}:${slug}`;

const readDone = (text: string) =>
  new Map(
    text
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [slug, day = ""] = line.split(" ");
        return [slug, day] as const;
      }),
  );
const writeDone = (done: Map<string, string>) => [...done].map(([slug, day]) => `${slug} ${day}`).join("\n");

function toEnrolment(row: EnrolmentRow): Enrolment {
  const [learnerId, programme = ""] = row.key.split(":");
  return {
    id: row.id,
    learnerId,
    programme,
    status: row.status ?? "Cancelled",
    how: row.how,
    done: readDone(row.completed),
    lastDay: row.lastDay,
    enrolledOn: row.enrolledOn,
    lastActive: row.lastActive,
    completedOn: row.completedOn,
  };
}

/** Whether the programme is open to this learner. Everything that is not free to read asks this first. */
export const isOpen = (enrolment: Pick<Enrolment, "status"> | null | undefined): boolean =>
  enrolment?.status === "Active" || enrolment?.status === "Completed";

export async function findEnrolment(learnerId: string, programme: string): Promise<Enrolment | null> {
  const row = await (await db()).enrolments.first({ key: keyOf(learnerId, programme) });
  return row && toEnrolment(row);
}

/** Every programme of one learner, the one used last first. */
export async function listEnrolments(learnerId: string): Promise<Enrolment[]> {
  const rows = await (await db()).enrolments.find({ where: { learner: learnerId } });
  return rows
    .map(toEnrolment)
    .filter((enrolment) => enrolment.learnerId === learnerId)
    .sort((a, b) => (b.lastActive ?? b.enrolledOn ?? "").localeCompare(a.lastActive ?? a.enrolledOn ?? ""));
}

/** Makes room for a programme that still has to be paid. It opens nothing. */
export function reserve(learner: Who, programme: What): Promise<Enrolment> {
  const key = keyOf(learner.id, programme.slug);
  return oneAtATime(`enrolment|${key}`, async () => {
    const { enrolments } = await db();
    const known = await enrolments.first({ key });
    if (known && isOpen(toEnrolment(known))) return toEnrolment(known);
    if (known) return toEnrolment(await enrolments.update(known.id, { status: "Awaiting payment" }));
    return toEnrolment(
      await enrolments.insert({
        name: `${learner.name}, ${programme.name}`,
        key,
        learner: [learner.id],
        programme: [programme.id],
        status: "Awaiting payment",
        progress: 0,
      }),
    );
  });
}

/** Opens a programme. Called for free programmes, by administrators, and after a payment was confirmed. */
export function open(learner: Who, programme: What, how: NonNullable<Enrolment["how"]>): Promise<Enrolment> {
  const key = keyOf(learner.id, programme.slug);
  return oneAtATime(`enrolment|${key}`, async () => {
    const { enrolments } = await db();
    const known = await enrolments.first({ key });
    if (known && isOpen(toEnrolment(known))) return toEnrolment(known);
    const now = new Date().toISOString();
    const values = { status: "Active", how, enrolledOn: known?.enrolledOn ?? now, lastActive: now } as const;
    if (known) return toEnrolment(await enrolments.update(known.id, values));
    const row = await enrolments.insert({
      name: `${learner.name}, ${programme.name}`,
      key,
      learner: [learner.id],
      programme: [programme.id],
      progress: 0,
      ...values,
    });
    // Two servers may have added a row at the same moment. The older one counts.
    const rows = await enrolments.find({ where: { key }, orderBy: [["createdAt", "asc"]] });
    if (rows.length > 1 && rows[0].id !== row.id) {
      await enrolments.remove(row.id);
      return toEnrolment(rows[0]);
    }
    return toEnrolment(row);
  });
}

/** Opens or closes an enrolment that is known by its id. Payments and administrators use this. */
export async function setStatus(id: string, status: "Active" | "Cancelled", how?: NonNullable<Enrolment["how"]>): Promise<Enrolment | null> {
  const { enrolments } = await db();
  const found = await enrolments.get(id);
  if (!found) return null;
  return oneAtATime(`enrolment|${found.key}`, async () => {
    const row = await enrolments.get(id);
    if (!row) return null;
    const enrolment = toEnrolment(row);
    if (status === "Active" && isOpen(enrolment)) return enrolment;
    const now = new Date().toISOString();
    return toEnrolment(
      await enrolments.update(id, status === "Active" ? { status, how, enrolledOn: row.enrolledOn ?? now, lastActive: now } : { status }),
    );
  });
}

export interface Progress {
  /** Numbers of the days that are done. */
  done: Set<number>;
  total: number;
  percent: number;
  /** The first day that is not done yet, or undefined when every day is done. */
  next: number | undefined;
}

export function progressOf(enrolment: Pick<Enrolment, "done">, programme: Pick<ProgrammeInfo, "days">): Progress {
  const done = new Set(programme.days.filter((day) => enrolment.done.has(day.slug)).map((day) => day.day));
  const total = programme.days.length;
  return {
    done,
    total,
    percent: total ? Math.round((done.size / total) * 100) : 0,
    next: programme.days.find((day) => !done.has(day.day))?.day,
  };
}

/** Marks a day as done, or as not done. Answers null if the programme is not open to this learner. */
export function setDay(learnerId: string, programme: What, day: string, isDone: boolean): Promise<Enrolment | null> {
  if (!programme.days.some((item) => item.slug === day)) return Promise.resolve(null);
  const key = keyOf(learnerId, programme.slug);
  return oneAtATime(`enrolment|${key}`, async () => {
    const { enrolments } = await db();
    const row = await enrolments.first({ key });
    const enrolment = row && toEnrolment(row);
    if (!enrolment || !isOpen(enrolment)) return null;
    if (enrolment.done.has(day) === isDone) return enrolment;
    if (isDone) enrolment.done.set(day, dayInIndia());
    else enrolment.done.delete(day);
    const progress = progressOf(enrolment, programme);
    const finished = progress.next === undefined;
    const now = new Date().toISOString();
    return toEnrolment(
      await enrolments.update(enrolment.id, {
        completed: writeDone(enrolment.done),
        progress: progress.percent / 100,
        status: finished ? "Completed" : "Active",
        completedOn: finished ? (enrolment.completedOn ?? now) : null,
        lastActive: now,
        lastDay: day,
      }),
    );
  });
}

/** Remembers which day was opened last. */
export async function noteDay(enrolment: Enrolment, day: string): Promise<void> {
  const today = new Date().toISOString();
  if (enrolment.lastDay === day && enrolment.lastActive?.slice(0, 10) === today.slice(0, 10)) return;
  await (await db()).enrolments.update(enrolment.id, { lastDay: day, lastActive: today });
}
