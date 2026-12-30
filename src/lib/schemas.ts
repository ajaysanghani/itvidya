import { z } from "zod";
import { CONTACT_TOPICS, PEOPLE, PILLARS } from "@/data/lists";
import type { ErrorKey } from "@/i18n/en/interactive";

/**
 * The rules for every form, used twice: in the browser for quick answers, and on the server, where it
 * counts. A message is the key of a text in the dictionary, so that it can be shown in any language.
 */
const say = (key: ErrorKey) => key;

const name = z.string().trim().min(1, say("name")).max(120, say("tooLong"));
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(200, say("email"))
  .regex(/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/, say("email"));
const longText = (min: number, max: number) => z.string().trim().min(1, say("required")).min(min, say("tooShort")).max(max, say("tooLong"));

/** Empty, or a full web address. */
const website = z
  .string()
  .trim()
  .max(500, say("tooLong"))
  .refine((value) => !value || /^https?:\/\/[^\s.]+\.\S{2,}$/i.test(value), say("url"));

const COMMON = ["password", "1234567890", "qwertyuiop", "iloveyou", "itvidya", "welcome123"];

export const newPassword = z
  .string()
  .min(10, say("passwordShort"))
  .max(200, say("passwordLong"))
  .refine((value) => {
    const plain = value.toLowerCase();
    return new Set(plain).size >= 5 && !COMMON.some((word) => plain.replaceAll(word, "").length < 4);
  }, say("passwordCommon"));

export const registerSchema = z.object({
  name,
  email,
  password: newPassword,
  person: z.enum(["", ...PEOPLE]),
  interests: z.array(z.enum(PILLARS)),
  agree: z.boolean().refine(Boolean, say("agree")),
  newsletter: z.boolean(),
});
export type RegisterValues = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, say("required")).max(200, say("passwordLong")),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({ email });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const resetSchema = z.object({ password: newPassword });
export type ResetValues = z.infer<typeof resetSchema>;

export const profileSchema = z.object({ name, person: z.enum(["", ...PEOPLE]), interests: z.array(z.enum(PILLARS)) });
export type ProfileValues = z.infer<typeof profileSchema>;

export const passwordSchema = z.object({ current: z.string().min(1, say("required")).max(200, say("passwordLong")), password: newPassword });
export type PasswordValues = z.infer<typeof passwordSchema>;

export const deleteAccountSchema = z.object({ password: z.string().min(1, say("required")).max(200, say("passwordLong")) });
export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>;

export const applicationSchema = z.object({
  name,
  email,
  background: longText(3, 1000),
  expertise: longText(3, 1000),
  experience: longText(3, 3000),
  proposal: longText(10, 5000),
  website,
  consent: z.boolean().refine(Boolean, say("consent")),
});
export type ApplicationValues = z.infer<typeof applicationSchema>;

export const contactSchema = z.object({
  name,
  email,
  phone: z.string().trim().max(30, say("tooLong")),
  topic: z.enum(CONTACT_TOPICS, say("choose")),
  message: longText(2, 5000),
});
export type ContactValues = z.infer<typeof contactSchema>;

export const newsletterSchema = z.object({ email });

/** One journal entry. */
export const JOURNAL_LIMIT = 10_000;
export const journalText = z.string().max(JOURNAL_LIMIT, say("tooLong"));

export const couponCode = z.string().trim().toUpperCase().max(40, say("coupon"));

/** The first problem of each field, for the answer of a Server Action. */
export function problems(error: z.ZodError): Record<string, string> {
  const found: Record<string, string> = {};
  for (const issue of error.issues) found[issue.path.join(".")] ??= issue.message;
  return found;
}
