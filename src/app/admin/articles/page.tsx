import type { Metadata } from "next";
import Link from "next/link";
import { adminPage, Choices, Empty, Heading, RowName, Status, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { shortDate } from "@/lib/format";
import { listArticles } from "@/server/admin/content";

export const metadata: Metadata = { title: "Articles" };

export default adminPage<PageProps<"/admin/articles">>(async ({ searchParams }) => {
  const { status } = await searchParams;
  const all = await listArticles();
  const current = status === "Draft" || status === "Published" ? status : "";
  const rows = current ? all.filter((row) => (row.status ?? "Draft") === current) : all;
  const count = (wanted: string) => all.filter((row) => (row.status ?? "Draft") === wanted).length;
  return (
    <>
      <Heading title="Articles" note="Articles, videos, recordings and downloads.">
        <Button asChild>
          <Link href="/admin/articles/new">Add an article</Link>
        </Button>
      </Heading>
      <div className="mb-6">
        <Choices
          label="Status"
          current={current}
          choices={[
            { value: "", label: `All (${all.length})`, href: "/admin/articles" },
            { value: "Published", label: `Published (${count("Published")})`, href: "/admin/articles?status=Published" },
            { value: "Draft", label: `Drafts (${count("Draft")})`, href: "/admin/articles?status=Draft" },
          ]}
        />
      </div>
      {rows.length ? (
        <Table
          label="Articles"
          columns={[{ label: "Title" }, { label: "Published on", wide: true }, { label: "Reviewed by", wide: true }, { label: "Status" }]}
          rows={rows.map((row) => ({
            key: row.id,
            cells: [
              <RowName key="name" href={`/admin/articles/${row.id}`} note={[row.kind, row.pillar].filter(Boolean).join(", ")}>
                {row.name}
              </RowName>,
              row.publishedOn ? shortDate(row.publishedOn) : <span className="text-ink-soft">Not yet</span>,
              row.reviewedBy || <span className="text-ink-soft">Nobody yet</span>,
              <Status key="status">{row.status ?? "Draft"}</Status>,
            ],
          }))}
        />
      ) : (
        <Empty>There is nothing with this status.</Empty>
      )}
    </>
  );
});
