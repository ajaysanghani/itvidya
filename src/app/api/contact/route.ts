import { MIN_FILL_MS, validateContact } from "@/lib/contact";
import { saveContactLead } from "@/lib/notion";

const short = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 500) : "");

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = Object(await request.json());
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  // Spam: a filled honeypot, or sent too soon after loading. Looks like success, but nothing is saved.
  if (body.homepage || (typeof body.elapsed === "number" && body.elapsed < MIN_FILL_MS)) {
    return Response.json({ ok: true });
  }

  const { fields, errors, ok } = validateContact(body);
  if (!ok) return Response.json({ ok: false, errors }, { status: 400 });

  // The form always reports how long it was open; without that this is not our form.
  if (typeof body.elapsed !== "number") return Response.json({ ok: false }, { status: 400 });

  const saved = await saveContactLead({ ...fields, page: short(body.page), referrer: short(body.referrer) });
  return Response.json({ ok: saved }, { status: saved ? 200 : 502 });
}
