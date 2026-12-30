import type { Metadata } from "next";
import { adminPage, Choices, Empty, Heading, RowName, Status, Table } from "@/components/admin/frame";
import { APPLICATION_STATUSES } from "@/data/lists";
import { longDate } from "@/lib/format";
import { listApplications } from "@/server/admin/office";

export const metadata: Metadata = { title: "Applications" };

export default adminPage<PageProps<"/admin/applications">>(async ({ searchParams }) => {
  const query = await searchParams;
  const status = APPLICATION_STATUSES.find((item) => item === query.status);
  const rows = await listApplications(status);
  return (
    <>
      <Heading title="Applications" note="People who would like to contribute or to facilitate." />
      <div className="mb-6">
        <Choices
          label="Status"
          current={status ?? ""}
          choices={[
            { value: "", label: "All", href: "/admin/applications" },
            ...APPLICATION_STATUSES.map((item) => ({ value: item, label: item, href: `/admin/applications?status=${encodeURIComponent(item)}` })),
          ]}
        />
      </div>
      {rows.length ? (
        <Table
          label="Applications"
          columns={[{ label: "Name" }, { label: "Would like to", wide: true }, { label: "Received", wide: true }, { label: "Status" }]}
          rows={rows.map((row) => ({
            key: row.id,
            cells: [
              <RowName key="name" href={`/admin/applications/${row.id}`} note={row.background.length > 90 ? `${row.background.slice(0, 90)}…` : row.background}>
                {row.name}
              </RowName>,
              row.kind === "Facilitator" ? "Facilitate" : "Contribute",
              longDate(row.createdAt),
              <Status key="status">{row.status ?? "New"}</Status>,
            ],
          }))}
        />
      ) : (
        <Empty>{status ? "There are no applications with this status." : "No applications yet. They come from the pages Become a Contributor and Become a Facilitator."}</Empty>
      )}
    </>
  );
});
