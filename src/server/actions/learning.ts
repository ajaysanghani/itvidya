"use server";

import { after } from "next/server";
import { findProgramme } from "../catalogue";
import { fail, type ActionResult } from "@/lib/result";
import { journalText } from "@/lib/schemas";
import { toggleSaved } from "../accounts";
import { findEnrolment, isOpen, setDay } from "../enrolments";
import { removeEntry, saveEntry } from "../journal";
import { log } from "../log";
import { mails } from "../mail";
import { checkOrder, sendReceipt, startCheckout, type Checkout } from "../payments";
import { isCheckoutSignature, paymentMode, testMessage, toPaise } from "../payments/gateway";
import { quote as quoteFor, type Quote } from "../payments/coupons";
import { currentMember, toLang } from "../session";

/** What a learner can do. The learner is always the one of the session, never one that the browser names. */

export async function setDayDone(programme: string, day: string, isDone: boolean, lang: string): Promise<ActionResult<{ finished: boolean }>> {
  const member = await currentMember();
  if (!member) return fail("session");
  try {
    const info = await findProgramme(toLang(lang), String(programme));
    const enrolment = info && (await setDay(member.id, info, String(day), Boolean(isDone)));
    if (!enrolment) return fail("notEnrolled");
    return { ok: true, data: { finished: enrolment.status === "Completed" } };
  } catch (error) {
    log.error("learning.day", error);
    return fail();
  }
}

/** Saves what someone wrote for a day. It is locked before it leaves this server. */
export async function saveJournal(programme: string, day: string, text: string, lang: string): Promise<ActionResult> {
  const member = await currentMember();
  if (!member) return fail("session");
  const checked = journalText.safeParse(text);
  if (!checked.success) return fail("tooLong");
  const place = { programme: String(programme).slice(0, 100), day: String(day).slice(0, 100) };
  try {
    const saved = await saveEntry(member.id, place, checked.data, async () => {
      const info = await findProgramme(toLang(lang), place.programme);
      const found = info?.days.find((item) => item.slug === place.day);
      if (!info || !found || !isOpen(await findEnrolment(member.id, info.slug))) return null;
      return { programmeName: info.name, dayName: found.name };
    });
    return saved ? { ok: true } : fail("notEnrolled");
  } catch (error) {
    log.error("journal.save", error);
    return fail();
  }
}

export async function deleteJournalEntry(id: string): Promise<ActionResult> {
  const member = await currentMember();
  if (!member) return fail("session");
  try {
    return (await removeEntry(member.id, String(id))) ? { ok: true } : fail();
  } catch (error) {
    log.error("journal.remove", error);
    return fail();
  }
}

export async function saveArticle(slug: string): Promise<ActionResult<{ saved: boolean }>> {
  const member = await currentMember();
  if (!member) return fail("session");
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return fail();
  try {
    return { ok: true, data: { saved: await toggleSaved(member, slug) } };
  } catch (error) {
    log.error("article.save", error);
    return fail();
  }
}

/* Enrolling and paying */

export async function checkCoupon(programme: string, code: string, lang: string): Promise<ActionResult<Quote>> {
  if (!(await currentMember())) return fail("session");
  try {
    const info = await findProgramme(toLang(lang), String(programme));
    if (!info?.open) return fail();
    const offer = await quoteFor(info, String(code).slice(0, 60));
    return "problem" in offer ? fail(offer.problem) : { ok: true, data: offer };
  } catch (error) {
    log.error("coupon", error);
    return fail();
  }
}

export async function enrol(programme: string, code: string, lang: string): Promise<ActionResult<Exclude<Checkout, { state: "problem" }>>> {
  const member = await currentMember();
  if (!member) return fail("session");
  const language = toLang(lang);
  try {
    const info = await findProgramme(language, String(programme));
    if (!info) return fail();
    const before = await findEnrolment(member.id, info.slug);
    const checkout = await startCheckout(member, info, String(code).slice(0, 60));
    if (checkout.state === "problem") return fail(checkout.problem);
    if (checkout.state === "open" && !isOpen(before)) {
      log.info("enrolment.opened", { programme: info.slug });
      after(() => mails.enrolled(member.email, member.name, info, language));
    }
    return { ok: true, data: checkout };
  } catch (error) {
    log.error("enrolment", error);
    return fail();
  }
}

/** The browser asks this after the payment window has closed, until the payment has arrived. */
export async function paymentState(
  order: string,
  receipt?: { payment: string; signature: string },
): Promise<ActionResult<{ state: "open" | "waiting" | "failed" }>> {
  const member = await currentMember();
  if (!member) return fail("session");
  if (receipt && paymentMode() === "razorpay" && !isCheckoutSignature(String(order), String(receipt.payment), String(receipt.signature))) {
    log.warn("payment.signature", { order: String(order).slice(0, 60) });
    return { ok: true, data: { state: "failed" } };
  }
  try {
    return { ok: true, data: { state: await checkOrder(member, String(order), (paid) => after(() => sendReceipt(paid))) } };
  } catch (error) {
    log.error("payment.state", error);
    return { ok: true, data: { state: "waiting" } };
  }
}

/** The buttons of the test gateway. It sends a signed message to our own webhook, as Razorpay would. */
export async function payInTest(order: string, rupees: number, succeeds: boolean): Promise<ActionResult> {
  if (paymentMode() !== "test") return fail();
  const { POST } = await import("@/app/api/razorpay/webhook/route");
  const message = testMessage(succeeds ? "payment.captured" : "payment.failed", {
    id: `pay_test_${order.slice(-12)}`,
    order_id: order,
    amount: toPaise(rupees),
    currency: "INR",
    status: succeeds ? "captured" : "failed",
  });
  const answer = await POST(new Request("http://localhost/api/razorpay/webhook", { method: "POST", ...message }));
  return answer.ok ? { ok: true } : fail();
}
