import "server-only";
import { db } from "@/data";
import { languages, type Lang } from "@/i18n/config";

export async function addToNewsletter(email: string, source: string, lang: Lang): Promise<void> {
  const store = await db();
  const known = await store.newsletter.first({ email });
  const agreedOn = new Date().toISOString();
  if (!known) await store.newsletter.insert({ email, status: "Subscribed", source, language: languages[lang].row, agreedOn });
  else if (known.status !== "Subscribed") await store.newsletter.update(known.id, { status: "Subscribed", source, agreedOn });
}
