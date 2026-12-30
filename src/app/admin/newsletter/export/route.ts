import { dayInIndia } from "@/lib/format";
import { csvCell, listSubscribers } from "@/server/admin/office";
import { log } from "@/server/log";
import { currentAdmin } from "@/server/session";

/** The addresses for the newsletter, as a file for a mailing service or a spreadsheet. */
export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return new Response("Not found", { status: 404 });
  const people = await listSubscribers();
  log.info("admin.newsletter.export", { admin: admin.id, count: people.length });
  const lines = [["Email", "Since", "From"], ...people.map(({ email, since, source }) => [email, since.slice(0, 10), source])];
  return new Response(`\uFEFF${lines.map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="itvidya-newsletter-${dayInIndia()}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
