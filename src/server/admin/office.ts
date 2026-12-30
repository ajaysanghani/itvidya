import "server-only";
import { db } from "@/data";
import type { ApplicationStatus } from "@/data/lists";
import type { Application, Coupon, Enrolment, Payment } from "@/data/schema";
import type { CouponValues, ReviewValues } from "@/lib/admin-schemas";
import { confirmPayment, type OnPaid } from "../payments";
import { findCaptured } from "../payments/gateway";
import { saveContributor, type Saved } from "./content";

/** Applications, enrolments, payments, coupons and the newsletter. */

/** The newest are shown. The whole list is in Notion. */
export const ROWS_SHOWN = 100;

const newest = { orderBy: [["createdAt", "desc"]] as ["createdAt", "desc"][], limit: ROWS_SHOWN };
const problem = (field: string, message: string): Saved => ({ problems: { [field]: message } });
const gone = problem("form", "This is no longer there. Someone may have deleted it.");

/* Applications */

export const listApplications = async (status?: ApplicationStatus): Promise<Application[]> =>
  (await db()).applications.find({ ...newest, where: status ? { status } : {} });

export const getApplication = async (id: string): Promise<Application | null> => (await db()).applications.get(id);

export async function reviewApplication(id: string, { status, notes }: ReviewValues): Promise<Saved> {
  const { applications } = await db();
  if (!(await applications.get(id))) return gone;
  await applications.update(id, { status, notes: notes.trim() });
  return { id };
}

/** Starts a public profile from an application, as a draft that still has to be written. */
export async function startProfile(id: string): Promise<Saved> {
  const row = await getApplication(id);
  if (!row) return gone;
  return saveContributor(null, { name: row.name, slug: "", work: row.background.slice(0, 200), about: row.experience.slice(0, 4000), website: row.website ?? "", order: "" });
}

/* Enrolments and payments */

export const ENROLMENT_STATUSES = ["Active", "Completed", "Awaiting payment", "Cancelled"] as const;

export async function listEnrolmentRows({ programme, status }: { programme?: string; status?: (typeof ENROLMENT_STATUSES)[number] }): Promise<Enrolment[]> {
  return (await db()).enrolments.find({ ...newest, where: { ...(programme ? { programme } : {}), ...(status ? { status } : {}) } });
}

export const listPayments = async (): Promise<Payment[]> => (await db()).payments.find(newest);

/** Asks Razorpay about an order whose message never came. */
export async function checkPayment(id: string, onPaid: OnPaid): Promise<Saved & { paid?: boolean }> {
  const row = await (await db()).payments.get(id);
  if (!row) return gone;
  if (row.status === "Paid" || row.status === "Refunded") return { id, paid: row.status === "Paid" };
  const captured = await findCaptured(row.order);
  if (!captured) return { id, paid: false };
  const outcome = await confirmPayment(captured, "checked by an administrator", onPaid);
  return { id, paid: outcome === "opened" || outcome === "already" };
}

/* Coupons */

export const listCoupons = async (): Promise<Coupon[]> =>
  (await (await db()).coupons.find()).sort((a, b) => Number(b.active) - Number(a.active) || a.code.localeCompare(b.code));

export async function saveCoupon(id: string | null, values: CouponValues): Promise<Saved> {
  const { coupons, programmes } = await db();
  const row = id ? await coupons.get(id) : null;
  if (id && !row) return gone;
  const twin = (await coupons.find()).find((coupon) => coupon.id !== id && coupon.code.trim().toUpperCase() === values.code);
  if (twin) return problem("code", "There is already a coupon with this code.");
  if (values.programme && !(await programmes.get(values.programme))) return problem("programme", "Choose a programme.");
  const content = {
    code: values.code,
    kind: values.kind,
    value: Number(values.value),
    programme: values.programme ? [values.programme] : [],
    active: values.active,
    endsOn: values.endsOn || null,
    limit: values.limit ? Number(values.limit) : null,
  };
  return { id: (row ? await coupons.update(row.id, content) : await coupons.insert({ ...content, used: 0 })).id };
}

/* Newsletter */

export async function listSubscribers() {
  const rows = await (await db()).newsletter.find({ where: { status: "Subscribed" }, orderBy: [["createdAt", "desc"]] });
  return rows.map(({ id, email, source, agreedOn, createdAt }) => ({ id, email, source, since: agreedOn ?? createdAt }));
}

/** Someone who no longer wants the newsletter. The row stays, so that it is known not to write again. */
export async function unsubscribe(id: string): Promise<Saved> {
  const { newsletter } = await db();
  if (!(await newsletter.get(id))) return gone;
  await newsletter.update(id, { status: "Unsubscribed" });
  return { id };
}

/** One cell of a file for a spreadsheet. A value that a spreadsheet would run as a formula is made harmless. */
export const csvCell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
