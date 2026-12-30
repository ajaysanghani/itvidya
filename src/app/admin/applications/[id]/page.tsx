import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Act } from "@/components/admin/act";
import { adminPage, Facts, Heading, Section, Status } from "@/components/admin/frame";
import { ReviewForm } from "@/components/admin/office-forms";
import { EditInNotion } from "@/components/admin/notion";
import { Button } from "@/components/ui/button";
import { longDate } from "@/lib/format";
import { safeUrl } from "@/lib/markdown";
import { startProfile } from "@/server/actions/admin";
import { getApplication } from "@/server/admin/office";

export const metadata: Metadata = { title: "Application" };

export default adminPage<PageProps<"/admin/applications/[id]">>(async ({ params }) => {
  const row = await getApplication((await params).id);
  if (!row) notFound();
  const website = safeUrl(row.website ?? "");
  const text = (words: string) => <span className="whitespace-pre-line">{words || "Nothing written"}</span>;
  return (
    <>
      <Heading
        title={row.name}
        back={{ href: "/admin/applications", label: "All applications" }}
        note={
          <>
            <Status>{row.status ?? "New"}</Status>
            <span>
              Would like to {row.kind === "Facilitator" ? "facilitate" : "contribute"}, since {longDate(row.createdAt)}
            </span>
            <EditInNotion link={row.link} />
          </>
        }
      >
        {row.status === "Accepted" && (
          <Act
            look="outline"
            action={startProfile.bind(null, row.id)}
            done="A profile is added as a draft."
            next="/admin/contributors"
            confirm={{ title: `Start a profile for ${row.name}?`, body: "It is filled in from the application and stays a draft. Please ask them to read it before you publish it.", yes: "Start a profile", look: "main" }}
          >
            Start a profile
          </Act>
        )}
        <Button asChild>
          <a href={`mailto:${row.email}?subject=${encodeURIComponent("Your application to ITVidya")}`}>Write an email</a>
        </Button>
      </Heading>
      <Section title="The application">
        <Facts
          facts={[
            ["Email", row.email],
            ["Professional background", text(row.background)],
            ["Areas of expertise", text(row.expertise)],
            ["Experience", text(row.experience)],
            [row.kind === "Facilitator" ? "How they would like to facilitate" : "Proposed contribution", text(row.proposal)],
            [
              "Website or profile",
              website ? (
                <a key="website" href={website} target="_blank" rel="noopener noreferrer nofollow" className="link">
                  {website}
                </a>
              ) : (
                "None"
              ),
            ],
            ["May be contacted", row.consent ? "Yes" : "No"],
          ]}
        />
      </Section>
      <Section title="Your decision" note="Changing the status sends no email. Please write to the person yourself.">
        <ReviewForm key={row.updatedAt} id={row.id} values={{ status: row.status ?? "New", notes: row.notes }} />
      </Section>
    </>
  );
});
