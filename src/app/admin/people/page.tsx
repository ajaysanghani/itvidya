import type { Metadata } from "next";
import Form from "next/form";
import { adminPage, Empty, Heading, RowName, Status, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { ROLES } from "@/data/lists";
import { longDate } from "@/lib/format";
import { listPeople, PEOPLE_SHOWN } from "@/server/admin/people";

export const metadata: Metadata = { title: "Accounts" };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

export default adminPage<PageProps<"/admin/people">>(async ({ searchParams }) => {
  const query = await searchParams;
  const search = one(query.q).trim();
  const role = ROLES.find((item) => item === query.role);
  const people = await listPeople({ search, role });
  return (
    <>
      <Heading title="Accounts" note="Everyone who has registered. Journals are private: they cannot be seen here or anywhere else." />
      <Form action="/admin/people" className="mb-8 flex flex-wrap items-end gap-3">
        <label className="grow basis-60 font-semibold sm:max-w-96">
          Name or email
          <Input name="q" type="search" defaultValue={search} className="mt-1.5 font-normal" />
        </label>
        <label className="font-semibold">
          Role
          <Select name="role" defaultValue={role ?? ""} className="mt-1.5 w-48 font-normal">
            <option value="">Everyone</option>
            {ROLES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </label>
        <Button type="submit" look="outline">
          Search
        </Button>
      </Form>
      {people.length ? (
        <>
          <Table
            label="Accounts"
            columns={[{ label: "Name" }, { label: "Role" }, { label: "Joined", wide: true }, { label: "Last seen", wide: true }]}
            rows={people.map((person) => ({
              key: person.id,
              cells: [
                <RowName key="name" href={`/admin/people/${person.id}`} note={person.email}>
                  {person.name}
                </RowName>,
                <span key="role" className="flex flex-wrap gap-2">
                  {person.role}
                  {person.suspended && <Status>Paused</Status>}
                </span>,
                longDate(person.joined),
                person.lastSeen ? longDate(person.lastSeen) : <span className="text-ink-soft">Not since then</span>,
              ],
            }))}
          />
          {people.length >= PEOPLE_SHOWN && <p className="mt-5 text-note text-ink-soft">These are the newest {PEOPLE_SHOWN}. Search by name or email to find someone else.</p>}
        </>
      ) : (
        <Empty>{search || role ? "Nobody fits this search. Part of a name or an email address is enough." : "Nobody has registered yet."}</Empty>
      )}
    </>
  );
});
