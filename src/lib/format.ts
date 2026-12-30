import { languages, type Lang } from "@/i18n/config";

const zone = "Asia/Kolkata";
const tag = (lang: Lang) => languages[lang].locale.replace("_", "-");

/** ₹499, or ₹1,499.50 when there are paise. */
export function price(rupees: number, lang: Lang = "en"): string {
  const whole = Number.isInteger(rupees);
  return new Intl.NumberFormat(tag(lang), {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(rupees);
}

/** 28 December 2026 */
export function longDate(value: string | Date, lang: Lang = "en"): string {
  return new Intl.DateTimeFormat(tag(lang), { day: "numeric", month: "long", year: "numeric", timeZone: zone }).format(new Date(value));
}

/** 28 Dec */
export function shortDate(value: string | Date, lang: Lang = "en"): string {
  return new Intl.DateTimeFormat(tag(lang), { day: "numeric", month: "short", timeZone: zone }).format(new Date(value));
}

/** 28 Dec 2026, 3:15 pm */
export function dateAndTime(value: string | Date, lang: Lang = "en"): string {
  return new Intl.DateTimeFormat(tag(lang), { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: zone }).format(
    new Date(value),
  );
}

/** The date in India, as 2026-12-28. */
export function dayInIndia(value: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(value);
}

/** Moves a day such as 2026-12-28 by a number of days. */
export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
