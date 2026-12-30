import type { Metadata } from "next";
import { Act } from "@/components/admin/act";
import { adminPage, Empty, Heading, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { longDate } from "@/lib/format";
import { unsubscribe } from "@/server/actions/admin";
import { listSubscribers, ROWS_SHOWN } from "@/server/admin/office";

export const metadata: Metadata = { title: "Newsletter" };

export default adminPage(async () => {
  const people = await listSubscribers();
  const shown = people.slice(0, ROWS_SHOWN);
  return (
    <>
      <Heading
        title="Newsletter"
        note={`${people.length === 1 ? "One person has" : `${people.length} people have`} asked for it. The site does not send the newsletter itself: download the list and use the service you like. Please give every issue a way to unsubscribe.`}
      >
        {people.length > 0 && (
          <Button asChild look="outline">
            <a href="/admin/newsletter/export" download>
              Download the list
            </a>
          </Button>
        )}
      </Heading>
      {people.length ? (
        <>
          <Table
            label="Newsletter"
            columns={[{ label: "Email" }, { label: "Since", wide: true }, { label: "From", wide: true }, { label: <span className="sr-only">Change</span> }]}
            rows={shown.map((person) => ({
              key: person.id,
              cells: [
                <span key="email" className="wrap-anywhere">
                  {person.email}
                </span>,
                longDate(person.since),
                person.source,
                <Act
                  key="remove"
                  look="quiet"
                  size="small"
                  action={unsubscribe.bind(null, person.id)}
                  done={`${person.email} is unsubscribed.`}
                  confirm={{ title: "Unsubscribe this person?", body: `${person.email} will no longer be in the list. Only they can subscribe again.`, yes: "Unsubscribe" }}
                >
                  Unsubscribe
                </Act>,
              ],
            }))}
          />
          {people.length > shown.length && <p className="mt-5 text-note text-ink-soft">These are the newest {ROWS_SHOWN}. The download holds all of them.</p>}
        </>
      ) : (
        <Empty>Nobody has asked for the newsletter yet. The form is at the end of the home page.</Empty>
      )}
    </>
  );
});
