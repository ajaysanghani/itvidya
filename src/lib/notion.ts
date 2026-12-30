import "server-only";
import type { ContactValues } from "./schemas";

/** Notion allows at most 2000 characters per rich text item. */
const CHUNK = 2000;

function chunkText(text: string) {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + CHUNK, text.length);
    // Never cut an emoji or other surrogate pair in half.
    if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end -= 1;
    chunks.push(text.slice(start, end));
    start = end;
  }
  return chunks;
}

/** Saves a contact message as a row in the shared leads database. True only if Notion accepted it. */
export async function saveContactLead(lead: ContactValues & { page: string; referrer: string }): Promise<boolean> {
  const token = process.env.NOTION_TOKEN?.trim();
  const databaseId = process.env.NOTION_LEADS_DATABASE_ID?.trim();
  if (!token || !databaseId) {
    console.error("Contact form: NOTION_TOKEN or NOTION_LEADS_DATABASE_ID is not set.");
    return false;
  }

  const message = [
    `Topic: ${lead.topic}`,
    "",
    lead.message,
    "",
    "— Lead source —",
    `Page: ${lead.page || "unknown"}`,
    `Referrer: ${lead.referrer || "none"}`,
  ].join("\n");

  try {
    const res = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        parent: { database_id: databaseId },
        properties: {
          Name: { title: [{ text: { content: lead.name } }] },
          Email: { email: lead.email },
          ...(lead.phone ? { Phone: { phone_number: lead.phone } } : {}),
          Type: { select: { name: "Contact" } },
          Website: { select: { name: "itvidya.com" } },
          Message: { rich_text: chunkText(message).map((content) => ({ text: { content } })) },
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return true;
    console.error(`Contact form: Notion returned ${res.status}: ${await res.text()}`);
  } catch (error) {
    console.error("Contact form: could not reach Notion:", error instanceof Error ? error.message : "unknown error");
  }
  return false;
}
