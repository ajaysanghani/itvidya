import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleForm } from "@/components/admin/content-forms";
import { Files } from "@/components/admin/files";
import { adminPage, Heading, Section, Status } from "@/components/admin/frame";
import { EditInNotion, LockedText } from "@/components/admin/notion";
import { Publish } from "@/components/admin/publish";
import { Prose } from "@/components/prose";
import { PILLARS, type KnowledgeKind } from "@/data/lists";
import type { ArticleValues } from "@/lib/admin-schemas";
import { withFiles } from "@/lib/markdown";
import { absoluteUrl } from "@/lib/seo";
import { FILE_PLACES, getArticle, listContributors, listDomains } from "@/server/admin/content";

export const metadata: Metadata = { title: "Article" };

const back = { href: "/admin/articles", label: "All articles" };
const base = absoluteUrl("/articles/");

const blank: ArticleValues = {
  name: "",
  slug: "",
  kind: "Article",
  pillar: PILLARS[0],
  domains: [],
  knowledge: [],
  summary: "",
  minutes: "",
  link: "",
  contributors: [],
  reviewedBy: "",
  aiDraft: false,
  publishedOn: "",
  featured: false,
  body: "",
};

export default adminPage<PageProps<"/admin/articles/[id]">>(async ({ params }) => {
  const { id } = await params;
  const [article, domains, contributors] = await Promise.all([id === "new" ? null : getArticle(id), listDomains(), listContributors()]);
  const options = {
    base,
    domains: domains.map(({ id, name }) => ({ value: id, label: name })),
    contributors: contributors.map(({ id, name }) => ({ value: id, label: name })),
  };
  if (id === "new") {
    return (
      <>
        <Heading title="Add an article" back={back} note="It starts as a draft. Files can be added once it is saved." />
        <ArticleForm id={null} values={blank} fixed={false} files={[]} locked={false} {...options} />
      </>
    );
  }
  if (!article) notFound();
  const { row, body, locked } = article;
  const files = row.file.map((file) => file.name);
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
        <Publish table="articles" id={row.id} name={row.name} status={row.status} page={`/articles/${row.slug}`} effect="Its page leaves the site. People who saved it no longer find it in their list." />
      </Heading>
      {locked && (
        <LockedText link={row.link}>
          <Prose markdown={withFiles(body, files, `/api/media/articles/${row.id}/file`)} files={`/api/media/articles/${row.id}/text`} />
        </LockedText>
      )}
      <ArticleForm
        key={row.updatedAt}
        id={row.id}
        values={{
          name: row.name,
          slug: row.slug,
          kind: row.kind ?? "Article",
          pillar: row.pillar ?? PILLARS[0],
          domains: row.domains,
          knowledge: row.knowledge as KnowledgeKind[],
          summary: row.summary,
          minutes: row.minutes === null ? "" : String(row.minutes),
          link: row.link ?? "",
          contributors: row.contributors,
          reviewedBy: row.reviewedBy,
          aiDraft: row.aiDraft,
          publishedOn: row.publishedOn?.slice(0, 10) ?? "",
          featured: row.featured,
          body,
        }}
        fixed={row.status !== "Draft"}
        files={files}
        locked={locked}
        {...options}
      />
      <div className="mt-12">
        <Section title="Files" note="For a video, a recording or a download, the first file is what the page offers. Pictures can also be placed in the text.">
          <Files place="articles" id={row.id} files={files} kinds={FILE_PLACES.articles.kinds} add="Add a file" />
        </Section>
      </div>
    </>
  );
});
