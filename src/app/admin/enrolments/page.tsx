import type { Metadata } from "next";
import Form from "next/form";
import { adminPage, Empty, Heading, RowName, Status, Table } from "@/components/admin/frame";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { longDate, shortDate } from "@/lib/format";
import { listProgrammes } from "@/server/admin/content";
import { ENROLMENT_STATUSES, listEnrolmentRows, ROWS_SHOWN } from "@/server/admin/office";

export const metadata: Metadata = { title: "Enrolments" };

export default adminPage<PageProps<"/admin/enrolments">>(async ({ searchParams }) => {
  const query = await searchParams;
  const programmes = await listProgrammes();
  const programme = programmes.find(({ row }) => row.id === query.programme)?.row.id;
  const status = ENROLMENT_STATUSES.find((item) => item === query.status);
  const rows = await listEnrolmentRows({ programme, status });
  const nameOf = new Map(programmes.map(({ row }) => [row.id, row.name]));
  return (
    <>
      <Heading title="Enrolments" note="Who is taking what. Open a person to give or close a programme." />
      <Form action="/admin/enrolments" className="mb-8 flex flex-wrap items-end gap-3">
        <label className="font-semibold">
          Programme
          <Select name="programme" defaultValue={programme ?? ""} className="mt-1.5 w-72 max-w-full font-normal">
            <option value="">Every programme</option>
            {programmes.map(({ row }) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="font-semibold">
          Status
          <Select name="status" defaultValue={status ?? ""} className="mt-1.5 w-56 font-normal">
            <option value="">Any status</option>
            {ENROLMENT_STATUSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </label>
        <Button type="submit" look="outline">
          Show
        </Button>
      </Form>
      {rows.length ? (
        <>
          <Table
            label="Enrolments"
            columns={[
              { label: "Person" },
              { label: "How", wide: true },
              { label: "Progress", figure: true },
              { label: "Enrolled on", wide: true },
              { label: "Last active", wide: true },
              { label: "Status" },
            ]}
            rows={rows.map((row) => {
              const title = nameOf.get(row.programme[0]) ?? "A programme that is gone";
              // The name of a row is "Person, Programme".
              const person = row.name.endsWith(`, ${title}`) ? row.name.slice(0, -title.length - 2) : row.name;
              return {
                key: row.id,
                cells: [
                  row.learner[0] ? (
                    <RowName key="name" href={`/admin/people/${row.learner[0]}`} note={title}>
                      {person || "No name"}
                    </RowName>
                  ) : (
                    <span key="name" className="text-ink-soft">
                      A deleted account
                      <span className="block text-small">{title}</span>
                    </span>
                  ),
                  row.how ?? "",
                  `${Math.round((row.progress ?? 0) * 100)}%`,
                  row.enrolledOn ? longDate(row.enrolledOn) : "",
                  row.lastActive ? shortDate(row.lastActive) : "",
                  <Status key="status">{row.status ?? "Cancelled"}</Status>,
                ],
              };
            })}
          />
          {rows.length >= ROWS_SHOWN && <p className="mt-5 text-note text-ink-soft">These are the newest {ROWS_SHOWN}. Choose a programme or a status to see others.</p>}
        </>
      ) : (
        <Empty>{programme || status ? "There are no enrolments like this." : "Nobody has enrolled yet."}</Empty>
      )}
    </>
  );
});
