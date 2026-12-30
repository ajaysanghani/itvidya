import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/data";
import type { ApplicationStatus } from "@/data/lists";
import { addDays, dayInIndia } from "@/lib/format";

/**
 * The numbers for the administration. They are worked out from the tables that are there anyway, and
 * hold only totals: no name, address or journal text is ever read into them.
 */
export const NUMBERS_TAG = "numbers";

/** The ranges that can be chosen, in days. */
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
/** Twice the longest range, so that each one can be compared with the time before it. */
const WINDOW = 2 * Math.max(...RANGES);

/** One number for each day of the window, the oldest first. */
type Daily = number[];

export interface ProgrammeNumbers {
  id: string;
  slug: string;
  name: string;
  /** How many days it has. */
  length: number;
  views: Daily;
  /** People who enrolled on each day, and how many of those have done a day, and all days, since. */
  enrolled: Daily;
  started: Daily;
  completed: Daily;
  /** Since the beginning. */
  total: { enrolled: number; started: number; completed: number };
}

export interface Numbers {
  days: string[];
  visits: Daily;
  pageViews: Daily;
  accounts: Daily;
  enrolments: Daily;
  daysCompleted: Daily;
  programmesCompleted: Daily;
  orders: Daily;
  /** Those of the orders that were paid, by the day of the order. */
  ordersPaid: Daily;
  /** Rupees, by the day of the payment. */
  income: Daily;
  applications: Daily;
  programmes: ProgrammeNumbers[];
  people: number;
  subscribers: number;
  applicationsByStatus: Partial<Record<ApplicationStatus, number>>;
  /** Of the accounts that are old enough, how many were used again so many days after they were made. */
  cameBack: { after: number; of: number; count: number }[];
  readAt: string;
}

const DAY_MS = 24 * 60 * 60_000;

export async function getNumbers(): Promise<Numbers> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(NUMBERS_TAG);

  const now = new Date();
  const days = Array.from({ length: WINDOW }, (_, i) => addDays(dayInIndia(now), i - WINDOW + 1));
  const placeOf = new Map(days.map((day, i) => [day, i]));
  const blank = (): Daily => days.map(() => 0);
  /** Adds to the day of a moment. Whatever lies before the window is left out. */
  const add = (list: Daily, moment: string | null | undefined, count = 1) => {
    if (!moment) return;
    const place = placeOf.get(moment.length > 10 ? dayInIndia(new Date(moment)) : moment);
    if (place !== undefined) list[place] += count;
  };

  const store = await db();
  const [visitRows, learners, enrolmentRows, payments, applications, subscribers, programmes, modules] = await Promise.all([
    store.dailyNumbers.find({ where: { day: { from: days[0] } } }),
    store.learners.find(),
    store.enrolments.find(),
    store.payments.find(),
    store.applications.find(),
    store.newsletter.find({ where: { status: "Subscribed" } }),
    store.programmes.find({ where: { status: { in: ["Published", "Archived"] } } }),
    store.modules.find({ where: { status: "Published" } }),
  ]);

  const list = programmes
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .map((row): ProgrammeNumbers => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      length: modules.filter((module) => module.programme.includes(row.id)).length,
      views: blank(),
      enrolled: blank(),
      started: blank(),
      completed: blank(),
      total: { enrolled: 0, started: 0, completed: 0 },
    }));
  const bySlug = new Map(list.map((programme) => [programme.slug, programme]));

  const visits = blank();
  const pageViews = blank();
  for (const row of visitRows) {
    add(visits, row.day, row.visits ?? 0);
    add(pageViews, row.day, row.pageViews ?? 0);
    for (const line of row.programmeViews.split("\n")) {
      const [slug, count] = line.split(" ");
      const programme = bySlug.get(slug);
      if (programme) add(programme.views, row.day, Number(count) || 0);
    }
  }

  const accounts = blank();
  for (const learner of learners) add(accounts, learner.createdAt);
  const cameBack = [7, 30].map((after) => {
    const old = learners.filter((learner) => now.getTime() - Date.parse(learner.createdAt) >= after * DAY_MS);
    const back = old.filter((learner) => learner.lastSeen && Date.parse(learner.lastSeen) - Date.parse(learner.createdAt) >= after * DAY_MS);
    return { after, of: old.length, count: back.length };
  });

  const enrolments = blank();
  const daysCompleted = blank();
  const programmesCompleted = blank();
  for (const row of enrolmentRows) {
    const isOpen = row.status === "Active" || row.status === "Completed";
    if (!isOpen) continue;
    const done = row.completed.split("\n").filter(Boolean);
    for (const line of done) add(daysCompleted, line.split(" ")[1]);
    if (row.status === "Completed") add(programmesCompleted, row.completedOn);
    add(enrolments, row.enrolledOn);
    const programme = bySlug.get(row.key.split(":")[1] ?? "");
    if (!programme) continue;
    add(programme.enrolled, row.enrolledOn);
    programme.total.enrolled++;
    if (done.length) {
      add(programme.started, row.enrolledOn);
      programme.total.started++;
    }
    if (row.status === "Completed") {
      add(programme.completed, row.enrolledOn);
      programme.total.completed++;
    }
  }

  const orders = blank();
  const ordersPaid = blank();
  const income = blank();
  for (const row of payments) {
    add(orders, row.createdAt);
    if (row.status === "Paid" || row.status === "Refunded") add(ordersPaid, row.createdAt);
    if (row.status === "Paid") add(income, row.paidOn, row.amount ?? 0);
  }

  const applicationDays = blank();
  const applicationsByStatus: Numbers["applicationsByStatus"] = {};
  for (const row of applications) {
    add(applicationDays, row.createdAt);
    const status = row.status ?? "New";
    applicationsByStatus[status] = (applicationsByStatus[status] ?? 0) + 1;
  }

  return {
    days,
    visits,
    pageViews,
    accounts,
    enrolments,
    daysCompleted,
    programmesCompleted,
    orders,
    ordersPaid,
    income,
    applications: applicationDays,
    programmes: list,
    people: learners.length,
    subscribers: subscribers.length,
    applicationsByStatus,
    cameBack,
    readAt: now.toISOString(),
  };
}

export const toRange = (value: unknown): Range => RANGES.find((range) => String(range) === value) ?? 30;

/** The days of a range, up to today. */
export const lastDays = <T>(list: T[], range: Range): T[] => list.slice(-range);

const add = (list: Daily) => list.reduce((sum, value) => sum + value, 0);
export const totalOf = (list: Daily, range: Range): number => add(list.slice(-range));
/** The same number of days before the range. */
export const totalBefore = (list: Daily, range: Range): number => add(list.slice(-2 * range, -range));

/** How many learners have completed each day of one programme, since the beginning. */
export async function getDayNumbers(programmeId: string): Promise<{ slug: string; name: string; done: number }[]> {
  const store = await db();
  const [days, rows] = await Promise.all([
    store.modules.find({ where: { programme: programmeId } }),
    store.enrolments.find({ where: { programme: programmeId } }),
  ]);
  const count = new Map<string, number>();
  for (const row of rows) {
    if (row.status !== "Active" && row.status !== "Completed") continue;
    for (const line of row.completed.split("\n")) {
      const slug = line.split(" ")[0];
      if (slug) count.set(slug, (count.get(slug) ?? 0) + 1);
    }
  }
  return days
    .filter((day) => day.status === "Published")
    .sort((a, b) => (a.day ?? 999) - (b.day ?? 999))
    .map((day) => ({ slug: day.slug, name: day.name, done: count.get(day.slug) ?? 0 }));
}
