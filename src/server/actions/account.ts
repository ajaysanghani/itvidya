"use server";

import { after } from "next/server";
import type { Sent } from "@/components/forms/action-form";
import { acceptsChanges } from "@/data";
import { localPath } from "@/i18n/config";
import { done, fail, failFields, type ActionResult } from "@/lib/result";
import {
  deleteAccountSchema,
  forgotSchema,
  loginSchema,
  passwordSchema,
  problems,
  profileSchema,
  registerSchema,
  resetSchema,
  type DeleteAccountValues,
  type ForgotValues,
  type LoginValues,
  type PasswordValues,
  type ProfileValues,
  type RegisterValues,
  type ResetValues,
} from "@/lib/schemas";
import * as accounts from "../accounts";
import { looksAutomatic, tooMany } from "../guard";
import { log } from "../log";
import { mails } from "../mail";
import { currentRow, endSession, safeNext, startSession, toLang } from "../session";

/**
 * Accounts. Each action checks the form again and asks who is logged in, because an action can be
 * called by anyone, with anything.
 */

type Next = { next: string };

export async function register(values: RegisterValues, sent: Sent, lang: string, next: string): Promise<ActionResult<Next>> {
  if (!acceptsChanges()) return fail("closed");
  const checked = registerSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (looksAutomatic(sent) || (await tooMany("register", 6, 10))) return fail("slow");
  const language = toLang(lang);
  try {
    const { learner, problem } = await accounts.register(checked.data, language);
    if (!learner) return failFields({ email: problem });
    await startSession(learner);
    after(() => mails.welcome(learner.email, learner.name, language));
    log.info("account.registered");
    return { ok: true, data: { next: safeNext(next, localPath(language, "/dashboard")) } };
  } catch (error) {
    log.error("account.register", error);
    return fail();
  }
}

export async function login(values: LoginValues, lang: string, next: string): Promise<ActionResult<Next>> {
  if (!acceptsChanges()) return fail("closed");
  const checked = loginSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (await tooMany("login", 20, 10)) return fail("slow");
  try {
    const { learner, problem } = await accounts.authenticate(checked.data.email, checked.data.password);
    if (!learner) return fail(problem);
    await startSession(learner);
    return { ok: true, data: { next: safeNext(next, localPath(toLang(lang), "/dashboard")) } };
  } catch (error) {
    log.error("account.login", error);
    return fail();
  }
}

export async function logout(): Promise<void> {
  await endSession();
}

/** Always gives the same answer, so that nobody can find out who has an account. */
export async function sendResetLink(values: ForgotValues, lang: string): Promise<ActionResult> {
  if (!acceptsChanges()) return fail("closed");
  const checked = forgotSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (await tooMany("forgot", 5, 15)) return fail("slow");
  const language = toLang(lang);
  after(async () => {
    try {
      const learner = await accounts.findByEmail(checked.data.email);
      if (learner?.status === "Active") await mails.reset(learner.email, learner.name, await accounts.createResetToken(learner, 1), language);
    } catch (error) {
      log.error("account.forgot", error);
    }
  });
  return done;
}

export async function resetPassword(values: ResetValues, token: string, lang: string): Promise<ActionResult<Next>> {
  const checked = resetSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (await tooMany("reset", 10, 15)) return fail("slow");
  try {
    const learner = await accounts.resetPassword(String(token), checked.data.password);
    if (!learner) return fail("link");
    await startSession(learner);
    return { ok: true, data: { next: localPath(toLang(lang), "/dashboard") } };
  } catch (error) {
    log.error("account.reset", error);
    return fail();
  }
}

export async function saveProfile(values: ProfileValues): Promise<ActionResult> {
  const row = await currentRow(true);
  if (!row) return fail("session");
  const checked = profileSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  try {
    await accounts.updateProfile(row.id, checked.data);
    return done;
  } catch (error) {
    log.error("account.profile", error);
    return fail();
  }
}

export async function changePassword(values: PasswordValues): Promise<ActionResult> {
  const row = await currentRow(true);
  if (!row) return fail("session");
  const checked = passwordSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (await tooMany("password", 10, 15)) return fail("slow");
  try {
    const learner = await accounts.changePassword(row, checked.data.current, checked.data.password);
    if (!learner) return failFields({ current: "password" });
    // The other sessions have just ended. This one goes on.
    await startSession(learner);
    return done;
  } catch (error) {
    log.error("account.password", error);
    return fail();
  }
}

export async function deleteAccount(values: DeleteAccountValues): Promise<ActionResult> {
  const row = await currentRow(true);
  if (!row) return fail("session");
  const checked = deleteAccountSchema.safeParse(values);
  if (!checked.success) return failFields(problems(checked.error));
  if (await tooMany("delete", 10, 15)) return fail("slow");
  try {
    if (!(await accounts.deleteAccount(row, checked.data.password))) return failFields({ password: "password" });
    await endSession();
    log.info("account.deleted");
    return done;
  } catch (error) {
    log.error("account.delete", error);
    return fail();
  }
}
