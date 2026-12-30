import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContributorForm } from "@/components/admin/content-forms";
import { Files } from "@/components/admin/files";
import { adminPage, Heading, Section, Status } from "@/components/admin/frame";
import { EditInNotion } from "@/components/admin/notion";
import { Publish } from "@/components/admin/publish";
import { db } from "@/data";
import { absoluteUrl } from "@/lib/seo";
import { FILE_PLACES } from "@/server/admin/content";

export const metadata: Metadata = { title: "Contributor" };

const back = { href: "/admin/contributors", label: "All contributors" };
const base = absoluteUrl("/contributors#");

export default adminPage<PageProps<"/admin/contributors/[id]">>(async ({ params }) => {
  const { id } = await params;
  if (id === "new") {
    return (
      <>
        <Heading title="Add a profile" back={back} note="It starts as a draft. Please publish it only after the person has read it and agreed." />
        <ContributorForm id={null} values={{ name: "", slug: "", work: "", about: "", website: "", order: "" }} fixed={false} base={base} />
      </>
    );
  }
  const row = await (await db()).contributors.get(id);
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
          table="contributors"
          id={row.id}
          name={row.name}
          status={row.status}
          page={`/contributors#${row.slug}`}
          effect="The profile leaves the site. Programmes and articles stay, but no longer name this person."
        />
      </Heading>
      <ContributorForm
        key={row.updatedAt}
        id={row.id}
        values={{ name: row.name, slug: row.slug, work: row.work, about: row.about, website: row.website ?? "", order: row.order === null ? "" : String(row.order) }}
        fixed={row.status !== "Draft"}
        base={base}
      />
      <div className="mt-12">
        <Section title="Photo" note="A new photo takes the place of the one before.">
          <Files place="contributors" id={row.id} files={row.photo.map((file) => file.name)} kinds={FILE_PLACES.contributors.kinds} add={row.photo.length ? "Choose another photo" : "Add a photo"} />
        </Section>
      </div>
    </>
  );
});
