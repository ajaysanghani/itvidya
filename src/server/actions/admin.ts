"use server";

import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";
import { dataMode } from "@/data";
import { ROLES } from "@/data/lists";
import {
  articleSchema,
  contributorSchema,
  couponSchema,
  daySchema,
  domainSchema,
  newDaySchema,
  newProgrammeSchema,
  programmeSchema,
  reviewSchema,
  type ArticleValues,
  type ContributorValues,
  type CouponValues,
  type DayValues,
  type DomainValues,
  type NewProgrammeValues,
  type ProgrammeValues,
  type ReviewValues,
} from "@/lib/admin-schemas";
import { done, fail, failFields, type ActionResult } from "@/lib/result";
import { problems } from "@/lib/schemas";
import * as content from "../admin/content";
import type { Saved } from "../admin/content";
import { NUMBERS_TAG } from "../admin/numbers";
import * as office from "../admin/office";
import * as people from "../admin/people";
import { CONTENT_TAG } from "../catalogue";
import { log } from "../log";
import { mails } from "../mail";
import { sendReceipt } from "../payments";
import { currentAdmin } from "../session";

/**
 * Everything an administrator can do. Each action asks first whether the person who calls it is an
 * administrator at this moment, whatever the page showed.
 */

type Work = (admin: string) => Promise<Saved>;
type Answer = Promise<ActionResult<{ id: string }>>;

async function asAdmin(what: string, work: Work): Answer {
  const admin = await currentAdmin();
  if (!admin) return fail("session");
  try {
    const { id, problems: found } = await work(admin.id);
    if (!id) {
      const { form, ...fields } = found ?? {};
      return { ok: false, ...(form ? { error: form } : {}), ...(Object.keys(fields).length ? { fields } : {}) };
    }
    log.info(`admin.${what}`, { admin: admin.id, row: id });
    return { ok: true, data: { id } };
  } catch (error) {
    log.error(`admin.${what}`, error, { admin: admin.id });
    return fail();
  }
}

/** The same for forms: what was sent is checked against the form's rules first. */
type Checked<Values> = { success: true; data: Values } | { success: false; error: Parameters<typeof problems>[0] };
const checkedAsAdmin = <Values>(what: string, checked: Checked<Values>, work: (values: Values, admin: string) => Promise<Saved>): Answer | ActionResult<{ id: string }> =>
  checked.success ? asAdmin(what, (admin) => work(checked.data, admin)) : failFields(problems(checked.error));

const settle = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Lets the site read its content again. */
function contentChanged() {
  updateTag(CONTENT_TAG);
  updateTag(NUMBERS_TAG);
  // Notion's lists can lag a moment behind what was saved, so they are read once more a little later.
  if (dataMode() === "notion") {
    after(async () => {
      await settle(6000);
      revalidateTag(CONTENT_TAG, "max");
    });
  }
}

/** For changes that visitors can see. */
const changing = <Values extends unknown[]>(work: (...values: Values) => Promise<Saved>) =>
  async (...values: Values): Promise<Saved> => {
    const saved = await work(...values);
    if (saved.id) contentChanged();
    return saved;
  };

/* Programmes and days */

export async function createProgramme(values: NewProgrammeValues): Answer {
  return checkedAsAdmin("programme.create", newProgrammeSchema.safeParse(values), changing(content.createProgramme));
}

export async function saveProgramme(id: string, values: ProgrammeValues): Answer {
  return checkedAsAdmin("programme.save", programmeSchema.safeParse(values), changing((checked) => content.saveProgramme(String(id), checked)));
}

export async function publishProgramme(id: string, withDays: boolean): Answer {
  return asAdmin("programme.publish", changing(() => content.publishProgramme(String(id), Boolean(withDays))));
}

export async function unpublishProgramme(id: string): Answer {
  return asAdmin("programme.unpublish", changing(() => content.unpublishProgramme(String(id))));
}

export async function addDay(programme: string, values: { name: string }): Answer {
  return checkedAsAdmin("day.create", newDaySchema.safeParse(values), changing(({ name }) => content.addDay(String(programme), name)));
}

export async function saveDay(id: string, values: DayValues): Answer {
  return checkedAsAdmin("day.save", daySchema.safeParse(values), changing((checked) => content.saveDay(String(id), checked)));
}

export async function setDayPublished(id: string, published: boolean): Answer {
  return asAdmin("day.status", changing(() => content.setDayPublished(String(id), Boolean(published))));
}

export async function moveDay(programme: string, id: string, place: number): Answer {
  return asAdmin("day.move", changing(() => content.moveDay(String(programme), String(id), Math.trunc(Number(place)) || 1)));
}

/* Domains, contributors and articles */

export async function saveDomain(id: string | null, values: DomainValues): Answer {
  return checkedAsAdmin("domain.save", domainSchema.safeParse(values), changing((checked) => content.saveDomain(id && String(id), checked)));
}

export async function saveContributor(id: string | null, values: ContributorValues): Answer {
  return checkedAsAdmin("contributor.save", contributorSchema.safeParse(values), changing((checked) => content.saveContributor(id && String(id), checked)));
}

export async function saveArticle(id: string | null, values: ArticleValues): Answer {
  return checkedAsAdmin("article.save", articleSchema.safeParse(values), changing((checked) => content.saveArticle(id && String(id), checked)));
}

export async function setPublished(table: string, id: string, published: boolean): Answer {
  if (table !== "domains" && table !== "contributors" && table !== "articles") return fail();
  return asAdmin(`${table}.status`, changing(() => content.setPublished(table, String(id), Boolean(published))));
}

export async function removeDraft(table: string, id: string): Answer {
  if (!["programmes", "modules", "domains", "contributors", "articles"].includes(table)) return fail();
  return asAdmin(`${table}.remove`, changing(() => content.removeDraft(table as Parameters<typeof content.removeDraft>[0], String(id))));
}

/* Files */

export async function addFile(place: string, id: string, form: FormData): Answer {
  const file = form.get("file");
  if (!content.isFilePlace(place) || !(file instanceof File)) return fail();
  return asAdmin("file.add", changing(() => content.addFile(place, String(id), file)));
}

export async function removeFile(place: string, id: string, name: string): Answer {
  if (!content.isFilePlace(place)) return fail();
  return asAdmin("file.remove", changing(() => content.removeFile(place, String(id), String(name))));
}

/* People and enrolments */

export async function setRole(id: string, role: string): Answer {
  const wanted = ROLES.find((item) => item === role);
  if (!wanted) return fail();
  return asAdmin("person.role", (admin) => people.setRole(String(id), wanted, admin));
}

export async function setSuspended(id: string, suspended: boolean): Answer {
  return asAdmin("person.status", (admin) => people.setSuspended(String(id), Boolean(suspended), admin));
}

export async function sendPasswordLink(id: string): Answer {
  return asAdmin("person.password", () => people.sendPasswordLink(String(id)));
}

export async function giveProgramme(id: string, programme: string): Answer {
  return asAdmin("enrolment.give", async () => {
    const given = await people.giveProgramme(String(id), String(programme));
    const { learner, programme: info, lang } = given;
    if (learner && info && lang) after(() => mails.enrolled(learner.email, learner.name, info, lang));
    updateTag(NUMBERS_TAG);
    return given;
  });
}

export async function setEnrolmentOpen(id: string, open: boolean): Answer {
  return asAdmin("enrolment.status", async () => {
    const saved = await people.setEnrolmentOpen(String(id), Boolean(open));
    updateTag(NUMBERS_TAG);
    return saved;
  });
}

/* Applications, payments, coupons and the newsletter */

export async function reviewApplication(id: string, values: ReviewValues): Answer {
  return checkedAsAdmin("application.review", reviewSchema.safeParse(values), async (checked) => {
    const saved = await office.reviewApplication(String(id), checked);
    updateTag(NUMBERS_TAG);
    return saved;
  });
}

export async function startProfile(id: string): Answer {
  return asAdmin("application.profile", () => office.startProfile(String(id)));
}

export async function checkPayment(id: string): Promise<ActionResult<{ paid: boolean }>> {
  let paid = false;
  const answer = await asAdmin("payment.check", async () => {
    const saved = await office.checkPayment(String(id), (order) => after(() => sendReceipt(order)));
    paid = saved.paid ?? false;
    updateTag(NUMBERS_TAG);
    return saved;
  });
  return answer.ok ? { ok: true, data: { paid } } : answer;
}

export async function saveCoupon(id: string | null, values: CouponValues): Answer {
  return checkedAsAdmin("coupon.save", couponSchema.safeParse(values), (checked) => office.saveCoupon(id && String(id), checked));
}

export async function unsubscribe(id: string): Answer {
  return asAdmin("newsletter.unsubscribe", () => office.unsubscribe(String(id)));
}

/* Setup */

/** Reads everything from Notion again, after changes that were made there. */
export async function refreshContent(): Promise<ActionResult> {
  if (!(await currentAdmin())) return fail("session");
  updateTag(CONTENT_TAG);
  updateTag(NUMBERS_TAG);
  return done;
}
