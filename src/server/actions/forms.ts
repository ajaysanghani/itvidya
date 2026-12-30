"use server";

import { after } from "next/server";
import type { Sent } from "@/components/forms/action-form";
import { acceptsChanges, dataMode, db } from "@/data";
import { saveContactLead } from "@/lib/notion";
import { done, fail, failFields, type ActionResult } from "@/lib/result";
import { applicationSchema, contactSchema, newsletterSchema, problems, type ApplicationValues, type ContactValues } from "@/lib/schemas";
import { looksAutomatic, tooMany } from "../guard";
import { log } from "../log";
import { mails, sendMail } from "../mail";
import { addToNewsletter } from "../newsletter";
import { currentMember, toLang } from "../session";

/** The forms that anyone can send. */

export async function subscribe(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const checked = newsletterSchema.safeParse({ email: form.get("email") });
  if (!checked.success) return failFields(problems(checked.error));
  if (form.get("homepage")) return done;
  if (!acceptsChanges()) return fail("newsletterClosed");
  if (await tooMany("newsletter", 5, 15)) return fail("slow");
  try {
    await addToNewsletter(checked.data.email, String(form.get("source") ?? "").slice(0, 80), toLang(form.get("lang")));
    return done;
  } catch (error) {
    log.error("newsletter", error);
    return fail();
  }
}

/** Goes to the shared leads database, as before. */
export async function sendMessage(values: ContactValues, sent: Sent & { referrer?: string }): Promise<ActionResult> {
  const checked = contactSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  // Looks like success, but nothing is saved.
  if (looksAutomatic(sent)) return done;
  if (await tooMany("contact", 5, 15)) return fail("slow");
  const lead = { ...checked.data, page: "/contact", referrer: String(sent.referrer ?? "").slice(0, 500) };
  if (dataMode() === "local" && !process.env.NOTION_TOKEN) {
    // On a developer's computer the message is kept with the emails, in .local/outbox/.
    await sendMail({ to: "the team", subject: `Message from the contact form: ${lead.topic}`, body: [`${lead.name}, ${lead.email} ${lead.phone}`, lead.message] });
    return done;
  }
  return (await saveContactLead(lead)) ? done : fail();
}

export async function apply(values: ApplicationValues, sent: Sent, kind: string, lang: string): Promise<ActionResult> {
  if (!acceptsChanges()) return fail("applicationsClosed");
  const checked = applicationSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (looksAutomatic(sent)) return done;
  if (await tooMany("application", 4, 60)) return fail("slow");
  const { data } = checked;
  try {
    const store = await db();
    await store.applications.insert({ ...data, website: data.website, kind: kind === "Facilitator" ? "Facilitator" : "Contributor", status: "New" });
    after(async () => {
      await mails.application(data.email, data.name, toLang(lang));
      await mails.team("A new application for ITVidya", [`${data.name} would like to take part.`], "/admin/applications");
    });
    log.info("application.received", { kind });
    return done;
  } catch (error) {
    log.error("application", error);
    return fail();
  }
}

/** Whether the visitor is a member, and with which name and address a form can begin. */
export async function whoAmI(): Promise<{ name: string; email: string } | null> {
  const member = await currentMember();
  return member && { name: member.name, email: member.email };
}
