import type { Metadata } from "next";
import Link from "next/link";
import { adminPage, Heading, RowName, Status, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { listContributors } from "@/server/admin/content";

export const metadata: Metadata = { title: "Contributors" };

export default adminPage(async () => {
  const contributors = await listContributors();
  return (
    <>
      <Heading title="Contributors" note="People and teams who write or review for ITVidya. Applications arrive in their own list.">
        <Button asChild>
          <Link href="/admin/contributors/new">Add a profile</Link>
        </Button>
      </Heading>
      <Table
        label="Contributors"
        columns={[{ label: "Name" }, { label: "Photo", wide: true }, { label: "Status" }]}
        rows={contributors.map((row) => ({
          key: row.id,
          cells: [
            <RowName key="name" href={`/admin/contributors/${row.id}`} note={row.work}>
              {row.name}
            </RowName>,
            row.photo.length ? "Yes" : <span className="text-ink-soft">No</span>,
            <Status key="status">{row.status ?? "Draft"}</Status>,
          ],
        }))}
      />
    </>
  );
});
