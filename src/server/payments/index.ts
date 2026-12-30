import "server-only";
import { db } from "@/data";
import type { ErrorKey } from "@/i18n/en/interactive";
import { langOf } from "../accounts";
import { getCatalogue, type ProgrammeInfo } from "../catalogue";
import { isOpen, open, reserve, setStatus } from "../enrolments";
import { log } from "../log";
import { mails } from "../mail";
import { oneAtATime } from "../one-at-a-time";
import type { Member } from "../session";
import { countUse, quote, type Quote } from "./coupons";
import { createOrder, findCaptured, paymentMode, toPaise, type GatewayPayment, type Order } from "./gateway";

/**
 * Paying for a programme. A programme opens in one of two ways only: a message from the payment
 * provider with a valid signature, or an answer that this server got from the provider itself. What
 * the browser says about a payment is never enough.
 */

export type Checkout =
  | { state: "open" }
  | { state: "pay"; order: Order; quote: Quote }
  | { state: "problem"; problem: ErrorKey | "off" };

/** Enrols at once if there is nothing to pay. Otherwise prepares an order. */
export async function startCheckout(member: Member, programme: ProgrammeInfo, code: string): Promise<Checkout> {
  const mode = paymentMode();
  if (!programme.open) return { state: "problem", problem: "failed" };
  if (programme.price === 0 || mode === "free") {
    await open(member, programme, "Free");
    return { state: "open" };
  }
  if (mode === "off") return { state: "problem", problem: "off" };

  const offer = await quote(programme, code);
  if ("problem" in offer) return { state: "problem", problem: offer.problem };
  if (offer.total === 0) {
    await open(member, programme, "Coupon");
    await countUse(offer.coupon);
    return { state: "open" };
  }

  const enrolment = await reserve(member, programme);
  if (isOpen(enrolment)) return { state: "open" };
  const { payments } = await db();
  const gateway = mode === "test" ? "Test" : "Razorpay";

  // Someone who comes back gets the same order again, as long as the amount has not changed.
  const earlier = (await payments.find({ where: { enrolment: enrolment.id }, orderBy: [["createdAt", "desc"]] })).find(
    (row) => (row.status === "Created" || row.status === "Failed") && row.gateway === gateway && row.amount === offer.total && row.coupon === offer.coupon,
  );
  if (earlier) {
    return { state: "pay", quote: offer, order: { id: earlier.order, gateway, key: gateway === "Razorpay" ? process.env.RAZORPAY_KEY_ID!.trim() : "" } };
  }

  const order = await createOrder(offer.total, enrolment.id.replaceAll("-", ""), { programme: programme.slug, enrolment: enrolment.id });
  await payments.insert({
    order: order.id,
    enrolment: [enrolment.id],
    learner: [member.id],
    programme: [programme.id],
    status: "Created",
    amount: offer.total,
    fullPrice: programme.price,
    coupon: offer.coupon,
    gateway: order.gateway,
  });
  log.info("payment.order", { order: order.id, programme: programme.slug, amount: offer.total });
  return { state: "pay", order, quote: offer };
}

export type Outcome = "opened" | "already" | "unknown" | "mismatch" | "refunded" | "noted";

/** Called with the number of the order, once for each payment, after its programme has been opened. */
export type OnPaid = (order: string) => void;

/** Opens the programme that an order was for. Safe to call any number of times, and in any order. */
export function confirmPayment(payment: GatewayPayment, event = "", onPaid?: OnPaid): Promise<Outcome> {
  const orderId = payment.order_id;
  if (!orderId) return Promise.resolve("unknown");
  return oneAtATime(`order|${orderId}`, async () => {
    const { payments } = await db();
    const row = await payments.first({ order: orderId });
    // The same Razorpay account may be used by other sites.
    if (!row) return "unknown";
    if (row.status === "Refunded") return "refunded";
    if (payment.status !== "captured" || payment.currency !== "INR" || payment.amount !== toPaise(row.amount ?? -1)) {
      log.error("payment.mismatch", "The payment does not match the order.", { order: orderId, payment: payment.id, amount: payment.amount });
      return "mismatch";
    }
    const first = row.status !== "Paid";
    if (first) {
      await payments.update(row.id, {
        status: "Paid",
        payment: payment.id,
        paidOn: new Date().toISOString(),
        events: [row.events, event].filter(Boolean).join("\n"),
      });
    }
    // Done every time: if Notion failed after the line above, the provider's next message repairs it.
    for (const id of row.enrolment) await setStatus(id, "Active", "Paid");
    if (first) {
      await countUse(row.coupon);
      log.info("payment.paid", { order: orderId, payment: payment.id, amount: row.amount });
      onPaid?.(orderId);
    }
    return first ? "opened" : "already";
  });
}

export function notePaymentFailed(payment: GatewayPayment, event = ""): Promise<Outcome> {
  const orderId = payment.order_id;
  if (!orderId) return Promise.resolve("unknown");
  return oneAtATime(`order|${orderId}`, async () => {
    const { payments } = await db();
    const row = await payments.first({ order: orderId });
    if (!row) return "unknown";
    // A learner may try again with the same order, so a failure never undoes a success.
    if (row.status !== "Created") return "noted";
    await payments.update(row.id, { status: "Failed", payment: payment.id, events: [row.events, event].filter(Boolean).join("\n") });
    return "noted";
  });
}

/** Closes the programme again when the whole amount was given back. */
export function noteRefund(payment: GatewayPayment, event = ""): Promise<Outcome> {
  const orderId = payment.order_id;
  if (!orderId) return Promise.resolve("unknown");
  return oneAtATime(`order|${orderId}`, async () => {
    const { payments } = await db();
    const row = await payments.first({ order: orderId });
    if (!row) return "unknown";
    if ((payment.amount_refunded ?? 0) < payment.amount) return "noted";
    if (row.status !== "Refunded") {
      await payments.update(row.id, { status: "Refunded", payment: payment.id, events: [row.events, event].filter(Boolean).join("\n") });
      log.info("payment.refunded", { order: orderId, payment: payment.id });
    }
    for (const id of row.enrolment) await setStatus(id, "Cancelled");
    return "refunded";
  });
}

/** Tells the learner that the payment has arrived and the programme is open. */
export async function sendReceipt(orderId: string): Promise<void> {
  const { payments, learners } = await db();
  const row = await payments.first({ order: orderId });
  const learner = row?.learner[0] ? await learners.get(row.learner[0]) : null;
  if (!row || !learner?.email) return;
  const lang = langOf(learner);
  const programme = (await getCatalogue(lang)).programmes.find((item) => row.programme.includes(item.id));
  if (programme) await mails.enrolled(learner.email, learner.name, programme, lang, row.amount ?? 0);
}

/** Whether the learner's payment has arrived. Asks the provider if its message is late. */
export async function checkOrder(member: Member, orderId: string, onPaid?: OnPaid): Promise<"open" | "waiting" | "failed"> {
  const { payments, enrolments } = await db();
  const row = await payments.first({ order: orderId });
  if (!row || !row.learner.includes(member.id)) return "failed";
  if (row.status !== "Paid") {
    const captured = await findCaptured(orderId);
    if (!captured) return row.status === "Failed" ? "failed" : "waiting";
    await confirmPayment(captured, "checked by the site", onPaid);
  }
  const enrolment = row.enrolment[0] ? await enrolments.get(row.enrolment[0]) : null;
  return enrolment?.status === "Active" || enrolment?.status === "Completed" ? "open" : "waiting";
}
