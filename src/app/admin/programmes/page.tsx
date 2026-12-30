import type { Metadata } from "next";
import Link from "next/link";
import { adminPage, Heading, RowName, Status, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { price } from "@/lib/format";
import { listProgrammes } from "@/server/admin/content";

export const metadata: Metadata = { title: "Programmes" };

export default adminPage(async () => {
  const programmes = await listProgrammes();
  return (
    <>
      <Heading title="Programmes" note="Learners see what is published. Everything else is only visible here.">
        <Button asChild>
          <Link href="/admin/programmes/new">Add a programme</Link>
        </Button>
      </Heading>
      <Table
        label="Programmes"
        columns={[{ label: "Name" }, { label: "Days", wide: true }, { label: "Price", figure: true, wide: true }, { label: "Reviewed by", wide: true }, { label: "Status" }]}
        rows={programmes.map(({ row, days, publishedDays }) => ({
          key: row.id,
          cells: [
            <RowName key="name" href={`/admin/programmes/${row.id}`} note={[row.kind, row.pillar, row.language !== "English" && row.language].filter(Boolean).join(", ")}>
              {row.name}
            </RowName>,
            days === publishedDays ? String(days) : `${days} (${publishedDays} published)`,
            row.price ? price(row.price) : "Free",
            row.reviewedBy || <span className="text-ink-soft">Nobody yet</span>,
            <Status key="status">{row.status ?? "Draft"}</Status>,
          ],
        }))}
      />
    </>
  );
});
