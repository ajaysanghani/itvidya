import "server-only";
import fs from "node:fs";
import path from "node:path";
import { brand } from "@/brand/brand";
import { dataMode } from "@/data";
import { textIn } from "@/i18n";
import { localPath, type Lang } from "@/i18n/config";
import { price } from "@/lib/format";
import { site } from "@/site";
import { log } from "./log";

/**
 * Sends email through Resend, if RESEND_API_KEY and EMAIL_FROM are set. On a developer's computer each
 * email is written to .local/outbox/ instead. A site without either still works: it only sends nothing.
 */
export interface Mail {
  to: string;
  subject: string;
  /** Paragraphs of plain text. */
  body: string[];
  button?: { label: string; url: string };
  replyTo?: string;
}

const access = () => {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  return key && from ? { key, from } : null;
};

export const canSendMail = () => Boolean(access()) || dataMode() === "local";

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function toHtml({ subject, body, button }: Mail): string {
  const { cotton, paper, ink, inkSoft, indigo, line } = brand.colors;
  const font = "Mukta, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const paragraphs = body.map((text) => `<p style="margin:0 0 16px">${escape(text).replace(/\n/g, "<br>")}</p>`).join("");
  const link = button
    ? `<p style="margin:26px 0"><a href="${escape(button.url)}" style="display:inline-block;padding:13px 22px;border-radius:6px;background:${indigo};color:${cotton};font-weight:600;text-decoration:none">${escape(button.label)}</a></p>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(subject)}</title></head><body style="margin:0;padding:28px 14px;background:${cotton};color:${ink};font:17px/1.6 ${font}"><div style="max-width:560px;margin:0 auto"><p style="margin:0 0 18px;color:${indigo};font:500 24px Georgia,serif">${brand.name}</p><div style="padding:28px 26px;border:1px solid ${line};background:${paper}">${paragraphs}${link}</div><p style="margin:18px 0 0;color:${inkSoft};font-size:15px">${escape(brand.positioning)}<br><a href="${site.url}" style="color:${indigo}">${site.url.replace(/^https?:\/\//, "")}</a></p></div></body></html>`;
}

const toText = ({ body, button }: Mail) => [...body, ...(button ? [`${button.label}: ${button.url}`] : []), `${brand.name}\n${site.url}`].join("\n\n");

export const outbox = () => path.join(/*turbopackIgnore: true*/ process.cwd(), ".local", "outbox");

/** Answers whether it was sent. It never throws, because no action should fail for the sake of an email. */
export async function sendMail(mail: Mail): Promise<boolean> {
  const service = access();
  try {
    if (!service) {
      if (dataMode() !== "local") return false;
      fs.mkdirSync(outbox(), { recursive: true });
      const name = `${new Date().toISOString().replace(/[:.]/g, "-")} ${mail.subject.replace(/[^\w ]/g, "").slice(0, 60)}`;
      fs.writeFileSync(path.join(outbox(), `${name}.html`), `<!-- To: ${mail.to} -->\n${toHtml(mail)}`);
      return true;
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${service.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: service.from,
        to: [mail.to],
        subject: mail.subject,
        html: toHtml(mail),
        text: toText(mail),
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Resend answered ${response.status}`);
    return true;
  } catch (error) {
    log.error("mail.failed", error);
    return false;
  }
}

const address = (lang: Lang, page: string) => `${site.url}${localPath(lang, page)}`;

/** The emails of the platform. Their words are in the dictionary, under "mail". */
export const mails = {
  welcome: (to: string, name: string, lang: Lang) => {
    const { welcome } = textIn(lang).mail;
    return sendMail({ to, subject: welcome.subject, body: welcome.body(name), button: { label: welcome.button, url: address(lang, "/explore") } });
  },
  /** `paid` is the amount in rupees, if there was one. */
  enrolled: (to: string, name: string, programme: { name: string; slug: string }, lang: Lang, paid = 0) => {
    const { enrolled } = textIn(lang).mail;
    return sendMail({
      to,
      subject: enrolled.subject(programme.name),
      body: [...enrolled.body(name, programme.name), ...(paid ? [enrolled.paid(price(paid, lang))] : [])],
      button: { label: enrolled.button, url: address(lang, `/learn/${programme.slug}/1`) },
    });
  },
  /** `help` is set when an administrator sends the link. It then works for longer. */
  reset: (to: string, name: string, token: string, lang: Lang, help = false) => {
    const { reset } = textIn(lang).mail;
    const body = help ? reset.help(name) : reset.body(name);
    return sendMail({ to, subject: reset.subject, body, button: { label: reset.button, url: resetLink(token, lang) } });
  },
  application: (to: string, name: string, lang: Lang) => {
    const { application } = textIn(lang).mail;
    return sendMail({ to, subject: application.subject, body: application.body(name) });
  },
  /** Tells the team that something is waiting. Only if ADMIN_EMAIL is set. */
  team: (subject: string, body: string[], page: string) => {
    const to = process.env.ADMIN_EMAIL?.trim();
    return to ? sendMail({ to, subject, body, button: { label: "Open the administration", url: `${site.url}${page}` } }) : Promise.resolve(false);
  },
};

export const resetLink = (token: string, lang: Lang) => `${address(lang, "/reset-password")}?token=${encodeURIComponent(token)}`;
