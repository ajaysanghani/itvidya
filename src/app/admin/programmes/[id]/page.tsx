import type { Metadata } from "next";
import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Act } from "@/components/admin/act";
import { NewDayForm, ProgrammeForm } from "@/components/admin/content-forms";
import { adminPage, Empty, Heading, Section, Status } from "@/components/admin/frame";
import { EditInNotion, LockedText } from "@/components/admin/notion";
import { Prose } from "@/components/prose";
import { Button } from "@/components/ui/button";
import type { ProgrammeValues } from "@/lib/admin-schemas";
import { absoluteUrl } from "@/lib/seo";
import { moveDay, publishProgramme, removeDraft, setDayPublished, unpublishProgramme } from "@/server/actions/admin";
import { getProgramme, hasFiles, listContributors, listDomains, missingIn } from "@/server/admin/content";
import { getDayNumbers } from "@/server/admin/numbers";

export const metadata: Metadata = { title: "Programme" };

const people = (count: number) => (count === 1 ? "One person is" : `${count} people are`);

export default adminPage<PageProps<"/admin/programmes/[id]">>(async ({ params }) => {
  const programme = await getProgramme((await params).id);
  if (!programme) notFound();
  const { row, body, days, enrolled } = programme;
  const [domains, contributors, finished] = await Promise.all([listDomains(), listContributors(), enrolled ? getDayNumbers(row.id) : []]);
  const doneBy = new Map(finished.map(({ slug, done }) => [slug, done]));
  const locked = hasFiles(body);

  const drafts = days.filter((day) => day.status !== "Published").length;
  const isOpen = row.status === "Published";
  const missing = missingIn(row, days.length);
  const values: ProgrammeValues = {
    name: row.name,
    slug: row.slug,
    kind: row.kind ?? "Programme",
    pillar: row.pillar ?? "Inner Awareness & Transformation",
    domains: row.domains,
    price: String(row.price ?? 0),
    summary: row.summary,
    objectives: row.objectives,
    audience: row.audience,
    contributors: row.contributors,
    reviewedBy: row.reviewedBy,
    aiDraft: row.aiDraft,
    featured: row.featured,
    order: row.order === null ? "" : String(row.order),
    introduction: body,
  };

  return (
    <>
      <Heading
        title={row.name}
        back={{ href: "/admin/programmes", label: "All programmes" }}
        note={
          <>
            <Status>{row.status ?? "Draft"}</Status>
            {enrolled > 0 && <span>{people(enrolled)} enrolled</span>}
            <EditInNotion link={row.link} />
          </>
        }
      >
        {isOpen ? (
          <>
            <Button asChild look="outline">
              <a href={`/programmes/${row.slug}`}>See it on the site</a>
            </Button>
            {drafts > 0 && (
              <Act look="outline" action={publishProgramme.bind(null, row.id, true)} done="The days that are ready are published.">
                Publish the other days
              </Act>
            )}
            <Act
              look="outline"
              action={unpublishProgramme.bind(null, row.id)}
              done="It is no longer on the site."
              confirm={{
                title: `Unpublish ${row.name}?`,
                body: enrolled ? `${people(enrolled)} enrolled, and will keep the programme. Nobody new can enrol.` : "It leaves the site and becomes a draft again.",
                yes: "Unpublish",
                look: "main",
              }}
            >
              Unpublish
            </Act>
          </>
        ) : (
          <>
            {row.status === "Draft" && (
              <Act
                look="quiet"
                className="text-madder hover:bg-madder-wash"
                action={removeDraft.bind(null, "programmes", row.id)}
                done="The draft is deleted."
                next="/admin/programmes"
                confirm={{ title: `Delete ${row.name}?`, body: "The draft and all its days go to the trash in Notion, where they can be restored for 30 days.", yes: "Delete" }}
              >
                Delete
              </Act>
            )}
            <Act action={publishProgramme.bind(null, row.id, true)} done={`${row.name} is published.`} disabled={missing.length > 0}>
              {row.status === "Archived" ? "Offer it again" : "Publish"}
            </Act>
          </>
        )}
      </Heading>

      {!isOpen && missing.length > 0 && (
        <div className="mb-10 max-w-[42rem] rounded-brand bg-indigo-wash px-5 py-4">
          <h2 className="text-title-s">Before you can publish it</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-note">
            {missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <Section wide title="Days" note={drafts > 0 && !isOpen ? "Publishing the programme also publishes every day that is ready." : undefined}>
        {days.length ? (
          <ol className="border-t">
            {days.map((day, i) => {
              const done = doneBy.get(day.slug);
              return (
                <li key={day.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b py-2">
                  <span className="w-7 shrink-0 font-heading text-title-s text-ink-soft tabular-nums">{i + 1}</span>
                  <div className="min-w-0 grow basis-52">
                    <Link href={`/admin/programmes/${row.id}/${day.id}`} className="font-semibold text-indigo hover:underline">
                      {day.name}
                    </Link>
                    <p className="text-small text-ink-soft">
                      {[day.minutes ? `${day.minutes} minutes` : "", day.materials.length ? `${day.materials.length} ${day.materials.length === 1 ? "file" : "files"}` : "", done ? `completed by ${done}` : ""]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                  <Status>{day.status ?? "Draft"}</Status>
                  <div className="flex items-center">
                    <Act look="quiet" size="icon" className="size-10" aria-label={`Move ${day.name} up`} title="Move up" disabled={i === 0} action={moveDay.bind(null, row.id, day.id, i)}>
                      <ArrowUp aria-hidden="true" />
                    </Act>
                    <Act
                      look="quiet"
                      size="icon"
                      className="size-10"
                      aria-label={`Move ${day.name} down`}
                      title="Move down"
                      disabled={i === days.length - 1}
                      action={moveDay.bind(null, row.id, day.id, i + 2)}
                    >
                      <ArrowDown aria-hidden="true" />
                    </Act>
                    <Act
                      look="quiet"
                      size="small"
                      className="w-26"
                      aria-label={`${day.status === "Published" ? "Unpublish" : "Publish"} ${day.name}`}
                      action={setDayPublished.bind(null, day.id, day.status !== "Published")}
                      done={day.status === "Published" ? "The day is a draft again." : "The day is published."}
                    >
                      {day.status === "Published" ? "Unpublish" : "Publish"}
                    </Act>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <Empty>There are no days yet. Add the first one below.</Empty>
        )}
        <div className="mt-8">
          <NewDayForm programme={row.id} />
        </div>
      </Section>

      <Section title="About the programme" note="What people read before they enrol.">
        {locked && (
          <LockedText link={row.link}>
            <Prose markdown={body} lower={2} files={`/api/media/programmes/${row.id}/text`} />
          </LockedText>
        )}
        <ProgrammeForm
          key={row.updatedAt}
          id={row.id}
          values={values}
          fixed={row.status !== "Draft"}
          base={absoluteUrl("/programmes/")}
          locked={locked}
          domains={domains.map(({ id, name }) => ({ value: id, label: name }))}
          contributors={contributors.map(({ id, name }) => ({ value: id, label: name }))}
        />
      </Section>
    </>
  );
});
