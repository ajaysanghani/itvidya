import "server-only";
import { db } from "@/data";
import type { Coupon } from "@/data/schema";
import type { ErrorKey } from "@/i18n/en/interactive";
import { dayInIndia } from "@/lib/format";
import { couponCode } from "@/lib/schemas";
import type { ProgrammeInfo } from "../catalogue";

export interface Quote {
  /** The price of the programme, what the coupon takes off, and what is left to pay. In rupees. */
  price: number;
  discount: number;
  total: number;
  /** The code that was used, or "". */
  coupon: string;
}

/** Razorpay's smallest payment is one rupee. */
const SMALLEST = 1;

export function reduce(price: number, coupon: Pick<Coupon, "kind" | "value">): number {
  const value = Math.max(0, coupon.value ?? 0);
  const discount = coupon.kind === "Rupees" ? value : (price * Math.min(value, 100)) / 100;
  // Whole rupees, in favour of the learner.
  const total = Math.floor(Math.max(0, price - discount));
  return total < SMALLEST ? 0 : total;
}

export async function findCoupon(code: string): Promise<Coupon | null> {
  const clean = couponCode.safeParse(code);
  if (!clean.success || !clean.data) return null;
  // Codes may be typed in small letters, in Notion too.
  return (await (await db()).coupons.find()).find((coupon) => coupon.code.trim().toUpperCase() === clean.data) ?? null;
}

/** What this learner has to pay. Always worked out on the server. */
export async function quote(programme: Pick<ProgrammeInfo, "id" | "price">, code = ""): Promise<Quote | { problem: ErrorKey }> {
  const { price } = programme;
  if (!code.trim()) return { price, discount: 0, total: price, coupon: "" };
  const coupon = await findCoupon(code);
  if (!coupon || !coupon.active || !coupon.kind || !coupon.value) return { problem: "coupon" };
  if (coupon.programme.length && !coupon.programme.includes(programme.id)) return { problem: "coupon" };
  if (coupon.endsOn && dayInIndia() > coupon.endsOn.slice(0, 10)) return { problem: "couponEnded" };
  if (coupon.limit !== null && (coupon.used ?? 0) >= coupon.limit) return { problem: "couponEnded" };
  const total = reduce(price, coupon);
  return { price, discount: price - total, total, coupon: coupon.code.trim().toUpperCase() };
}

export async function countUse(code: string): Promise<void> {
  const coupon = code ? await findCoupon(code) : null;
  if (coupon) await (await db()).coupons.update(coupon.id, { used: (coupon.used ?? 0) + 1 });
}
