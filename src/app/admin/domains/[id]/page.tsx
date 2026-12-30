import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DomainForm } from "@/components/admin/content-forms";
import { adminPage, Heading, Status } from "@/components/admin/frame";
import { EditInNotion } from "@/components/admin/notion";
import { Publish } from "@/components/admin/publish";
import { db } from "@/data";
import { PILLARS } from "@/data/lists";
import { absoluteUrl } from "@/lib/seo";

export const metadata: Metadata = { title: "Domain" };

const back = { href: "/admin/domains", label: "All domains" };
const base = absoluteUrl("/domains/");

export default adminPage<PageProps<"/admin/domains/[id]">>(async ({ params }) => {
  const { id } = await params;
  if (id === "new") {
    return (
      <>
        <Heading title="Add a domain" back={back} note="It starts as a draft. Programmes and articles can use it once it is published." />
        <DomainForm id={null} values={{ name: "", slug: "", pillar: PILLARS[0], summary: "", order: "" }} fixed={false} base={base} />
      </>
    );
  }
  const row = await (await db()).domains.get(id);
  if (!row) notFound();
  return (
    <>
      <Heading
        title={row.name}
        back={back}
        note={
          <>
            <Status>{row.status ?? "Draft"}</Status>
            <EditInNotion link={row.link} />
          </>
        }
      >
        <Publish
          table="domains"
          id={row.id}
          name={row.name}
          status={row.status}
          page={`/domains/${row.slug}`}
          effect="Its page leaves the site. Programmes and articles stay, but no longer name this domain."
        />
      </Heading>
      <DomainForm
        key={row.updatedAt}
        id={row.id}
        values={{ name: row.name, slug: row.slug, pillar: row.pillar ?? PILLARS[0], summary: row.summary, order: row.order === null ? "" : String(row.order) }}
        fixed={row.status !== "Draft"}
        base={base}
      />
    </>
  );
});
