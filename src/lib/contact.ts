/** Contact form rules, shared by the form (instant feedback) and the API route (the real check). */

export const CONTACT_TOPICS = [
  "Question or feedback",
  "Correction",
  "Contribution or review",
  "Educator or facilitator",
] as const;

/** Where the proposal form leaves its text (this browser tab only) for the contact form to pick up. */
export const PROPOSAL_KEY = "itvidya:proposal";

/** Forms sent sooner than this after loading are treated as spam. */
export const MIN_FILL_MS = 3000;

// Notion rejects email values longer than 200 characters.
const LIMITS = { name: 120, email: 200, phone: 30, message: 5000 } as const;

export interface ContactFields {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>;

/** Trims every field, treats anything that is not text as empty, and reports problems per field. */
export function validateContact(input: Partial<Record<keyof ContactFields, unknown>>) {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const fields: ContactFields = {
    name: text(input.name),
    email: text(input.email),
    phone: text(input.phone),
    topic: text(input.topic),
    message: text(input.message),
  };
  const errors: ContactErrors = {};

  if (!fields.name) errors.name = "Please add your name.";
  else if (fields.name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  if (!fields.email) errors.email = "Please add your email address.";
  else if (fields.email.length > LIMITS.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email))
    errors.email = "Please check your email address.";

  if (fields.phone.length > LIMITS.phone) errors.phone = `Please keep your phone number under ${LIMITS.phone} characters.`;

  if (!CONTACT_TOPICS.some((t) => t === fields.topic)) errors.topic = "Please choose a topic.";

  if (!fields.message) errors.message = "Please write a message.";
  else if (fields.message.length > LIMITS.message)
    errors.message = `Please shorten your message to ${LIMITS.message} characters (it has ${fields.message.length}).`;

  return { fields, errors, ok: Object.keys(errors).length === 0 };
}
