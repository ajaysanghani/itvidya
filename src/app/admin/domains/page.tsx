import type { Metadata } from "next";
import Link from "next/link";
import { adminPage, Empty, Heading, RowName, Section, Status, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { PILLARS } from "@/data/lists";
import { listArticles, listDomains, listProgrammes } from "@/server/admin/content";

export const metadata: Metadata = { title: "Domains" };

export default adminPage(async () => {
  const [domains, programmes, articles] = await Promise.all([listDomains(), listProgrammes(), listArticles()]);
  return (
    <>
      <Heading title="Domains" note="The areas of learning under the three pillars. You can add as many as you like.">
        <Button asChild>
          <Link href="/admin/domains/new">Add a domain</Link>
        </Button>
      </Heading>
      {PILLARS.map((pillar) => {
        const rows = domains.filter((domain) => (domain.pillar ?? PILLARS[0]) === pillar);
        return (
          <Section key={pillar} wide title={pillar}>
            {rows.length ? (
              <Table
                label={pillar}
                columns={[{ label: "Name" }, { label: "Programmes", figure: true, wide: true }, { label: "Articles", figure: true, wide: true }, { label: "Status" }]}
                rows={rows.map((row) => ({
                  key: row.id,
                  cells: [
                    <RowName key="name" href={`/admin/domains/${row.id}`} note={row.summary}>
                      {row.name}
                    </RowName>,
                    programmes.filter((programme) => programme.row.domains.includes(row.id)).length,
                    articles.filter((article) => article.domains.includes(row.id)).length,
                    <Status key="status">{row.status ?? "Draft"}</Status>,
                  ],
                }))}
              />
            ) : (
              <Empty>No domains yet.</Empty>
            )}
          </Section>
        );
      })}
    </>
  );
});
