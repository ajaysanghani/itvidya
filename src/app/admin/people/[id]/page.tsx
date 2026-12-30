import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Act } from "@/components/admin/act";
import { adminPage, Empty, Facts, Heading, Section, Status, Table } from "@/components/admin/frame";
import { GiveForm, RoleForm } from "@/components/admin/office-forms";
import { EditInNotion } from "@/components/admin/notion";
import { longDate, price } from "@/lib/format";
import { sendPasswordLink, setEnrolmentOpen, setSuspended } from "@/server/actions/admin";
import { getPerson } from "@/server/admin/people";

export const metadata: Metadata = { title: "Account" };

export default adminPage<PageProps<"/admin/people/[id]">>(async ({ params }, admin) => {
  const details = await getPerson((await params).id);
  if (!details) notFound();
  const { person, enrolments, payments, others } = details;
  const self = person.id === admin.id;
  return (
    <>
      <Heading
        title={person.name}
        back={{ href: "/admin/people", label: "All accounts" }}
        note={
          <>
            <a href={`mailto:${person.email}`} className="link">
              {person.email}
            </a>
            {person.suspended && <Status>Paused</Status>}
            <EditInNotion link={person.link} />
          </>
        }
      />

      <Section title="About">
        <Facts
          facts={[
            ["Describes themselves as", person.describes || "Not said"],
            ["Interested in", person.interests.join(", ") || "Not said"],
            ["Joined on", longDate(person.joined)],
            ["Last seen on", person.lastSeen ? longDate(person.lastSeen) : "Not since then"],
          ]}
        />
      </Section>

      <Section title="Programmes">
        {enrolments.length ? (
          <Table
            label="Programmes"
            columns={[{ label: "Programme" }, { label: "Days done" }, { label: "Status" }, { label: <span className="sr-only">Change</span> }]}
            rows={enrolments.map(({ enrolment, name, days, done }) => {
              const isOpen = enrolment.status === "Active" || enrolment.status === "Completed";
              return {
                key: enrolment.id,
                cells: [
                  <>
                    {name}
                    <span className="block text-small text-ink-soft">
                      {[enrolment.how, enrolment.enrolledOn && `since ${longDate(enrolment.enrolledOn)}`].filter(Boolean).join(", ")}
                    </span>
                  </>,
                  `${done} of ${days}`,
                  <Status key="status">{enrolment.status}</Status>,
                  enrolment.status !== "Awaiting payment" && (
                    <Act
                      look="quiet"
                      size="small"
                      action={setEnrolmentOpen.bind(null, enrolment.id, !isOpen)}
                      done={isOpen ? "The programme is closed for them." : "The programme is open again."}
                      confirm={
                        isOpen
                          ? { title: `Close ${name} for ${person.name}?`, body: "They can no longer open its days. Their progress and their journal stay, and you can open it again.", yes: "Close it" }
                          : undefined
                      }
                    >
                      {isOpen ? "Close" : "Open again"}
                    </Act>
                  ),
                ],
              };
            })}
          />
        ) : (
          <Empty>Not enrolled in anything yet.</Empty>
        )}
        {others.length > 0 && (
          <div className="mt-7">
            <h3 className="mb-2 font-text font-semibold">Give a programme</h3>
            <GiveForm id={person.id} programmes={others} />
          </div>
        )}
      </Section>

      {payments.length > 0 && (
        <Section title="Payments">
          <Table
            label="Payments"
            columns={[{ label: "Order" }, { label: "Amount", figure: true }, { label: "Date", wide: true }, { label: "Status" }]}
            rows={payments.map((row) => ({
              key: row.id,
              cells: [
                <span key="order" className="wrap-anywhere">
                  {row.order}
                </span>,
                price(row.amount ?? 0),
                longDate(row.paidOn ?? row.createdAt),
                <Status key="status">{row.status ?? "Created"}</Status>,
              ],
            }))}
          />
        </Section>
      )}

      <Section title="Role" note={self ? "Only another administrator can change your role." : "What this person may do on the site."}>
        {self ? <p>{person.role}</p> : <RoleForm key={person.role} id={person.id} name={person.name} role={person.role} />}
      </Section>

      <Section title="Access" note={self ? undefined : "The link for a new password goes to the person's own address. You do not see it."}>
        {self ? (
          <p>This is your own account. You can change your password on the site, under Your account.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {!person.suspended && (
              <Act look="outline" action={sendPasswordLink.bind(null, person.id)} done={`The link is on its way to ${person.email}.`}>
                Send a link for a new password
              </Act>
            )}
            <Act
              look="outline"
              action={setSuspended.bind(null, person.id, !person.suspended)}
              done={person.suspended ? "The account is open again." : "The account is paused."}
              confirm={
                person.suspended
                  ? undefined
                  : { title: `Pause the account of ${person.name}?`, body: "They are logged out at once and cannot log in. Nothing is deleted, and you can open the account again.", yes: "Pause the account" }
              }
            >
              {person.suspended ? "Open the account again" : "Pause the account"}
            </Act>
          </div>
        )}
      </Section>
    </>
  );
});
