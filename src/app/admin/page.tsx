import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { adminPage, Choices, Facts, Heading, RowName, Section, Table } from "@/components/admin/frame";
import { LineChart } from "@/components/admin/line-chart";
import { Meter, toShare } from "@/components/admin/meter";
import { dateAndTime, price } from "@/lib/format";
import { getNumbers, lastDays, RANGES, toRange, totalBefore, totalOf, type Range } from "@/server/admin/numbers";
import { readSetup } from "@/server/admin/setup";

export const metadata: Metadata = { title: "Overview" };

const whole = (value: number) => value.toLocaleString("en-IN");

/** One number, and how it compares with the same number of days before. */
function Figure({ label, now, before, range, write = whole }: { label: string; now: number; before: number; range: Range; write?: (value: number) => string }) {
  const difference = now - before;
  const change = !before ? (now ? "None" : "None either") : difference === 0 ? "The same as" : `${write(Math.abs(difference))} ${difference > 0 ? "more" : "fewer"} than`;
  return (
    <div className="border-t-2 border-indigo pt-3">
      <p className="text-note">{label}</p>
      <p className="mt-1 font-heading text-title-l leading-none">{write(now)}</p>
      <p className="mt-2.5 text-small text-ink-soft">
        {change} in the {range} days before
      </p>
    </div>
  );
}

export default adminPage<PageProps<"/admin">>(async ({ searchParams }) => {
  const range = toRange((await searchParams).days);
  const numbers = await getNumbers();
  const total = (list: number[]) => totalOf(list, range);
  const before = (list: number[]) => totalBefore(list, range);
  const days = lastDays(numbers.days, range);

  const { New: fresh = 0, "In review": inReview = 0, "On hold": onHold = 0, Accepted: accepted = 0, Declined: declined = 0 } = numbers.applicationsByStatus;
  const missing = readSetup().filter(({ state }) => state === "missing");
  const waiting: ReactNode[] = [
    ...(fresh ? [<Link key="new" href="/admin/applications?status=New" className="link">{fresh === 1 ? "One new application to read" : `${fresh} new applications to read`}</Link>] : []),
    ...missing.map(({ name }) => (
      <Link key={name} href="/admin/setup" className="link">
        {name}: not set up yet
      </Link>
    )),
  ];

  const views = numbers.programmes.map((programme) => total(programme.views)).reduce((sum, value) => sum + value, 0);
  const rows = numbers.programmes.map((programme) => {
    const enrolled = total(programme.enrolled);
    return {
      key: programme.id,
      cells: [
        <RowName key="name" href={`/admin/programmes/${programme.id}`}>
          {programme.name}
        </RowName>,
        whole(total(programme.views)),
        whole(enrolled),
        <Meter key="began" part={total(programme.started)} whole={enrolled} />,
        <Meter key="finished" part={total(programme.completed)} whole={enrolled} />,
        whole(programme.total.enrolled),
      ],
    };
  });

  return (
    <>
      <Heading title="Overview" note={`Counted on ${dateAndTime(numbers.readAt)}. The numbers are at most five minutes old.`}>
        <Choices
          label="Period"
          current={String(range)}
          choices={RANGES.map((value) => ({ value: String(value), label: `${value} days`, href: value === 30 ? "/admin" : `/admin?days=${value}` }))}
        />
      </Heading>

      {waiting.length > 0 && (
        <section className="mb-10 rounded-brand bg-indigo-wash px-5 py-4">
          <h2 className="text-title-s">Waiting for you</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-note">
            {waiting.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-14 grid grid-cols-2 gap-x-8 gap-y-8 xl:grid-cols-4">
        <Figure label="Visits" now={total(numbers.visits)} before={before(numbers.visits)} range={range} />
        <Figure label="New accounts" now={total(numbers.accounts)} before={before(numbers.accounts)} range={range} />
        <Figure label="Enrolments" now={total(numbers.enrolments)} before={before(numbers.enrolments)} range={range} />
        <Figure label="Income" now={total(numbers.income)} before={before(numbers.income)} range={range} write={(value) => price(value)} />
      </div>

      <div className="mb-14 grid gap-x-12 gap-y-12 xl:grid-cols-2">
        <LineChart title="Visits" days={days} series={[{ name: "Visits", values: lastDays(numbers.visits, range) }]} empty="No visits were counted in these days." />
        <LineChart
          title="Accounts and enrolments"
          days={days}
          series={[
            { name: "New accounts", values: lastDays(numbers.accounts, range) },
            { name: "Enrolments", values: lastDays(numbers.enrolments, range) },
          ]}
          empty="Nobody registered or enrolled in these days."
        />
      </div>

      <Section wide title="Programmes" note="How many people enrolled in this period, and how far they have come since.">
        <Table
          label="Programmes"
          columns={[
            { label: "Programme" },
            { label: "Views", figure: true, wide: true },
            { label: "Enrolled", figure: true },
            { label: "Began", wide: true },
            { label: "Finished" },
            { label: "Enrolled in all", figure: true, wide: true },
          ]}
          rows={rows}
        />
      </Section>

      <Section title="From visit to learning">
        <Facts
          facts={[
            ["Visits that led to an account", `${toShare(total(numbers.accounts), total(numbers.visits))} (${whole(total(numbers.accounts))} of ${whole(total(numbers.visits))})`],
            ["Views of a programme that led to an enrolment", `${toShare(total(numbers.enrolments), views)} (${whole(total(numbers.enrolments))} of ${whole(views)})`],
            ["Orders that were paid", `${toShare(total(numbers.ordersPaid), total(numbers.orders))} (${whole(total(numbers.ordersPaid))} of ${whole(total(numbers.orders))})`],
            ["Pages seen", whole(total(numbers.pageViews))],
            ["Days completed", whole(total(numbers.daysCompleted))],
            ["Programmes completed", whole(total(numbers.programmesCompleted))],
          ]}
        />
      </Section>

      <Section title="People" note="Since the beginning, whatever period is chosen above.">
        <Facts
          facts={[
            ["Accounts", whole(numbers.people)],
            ...numbers.cameBack.map(({ after, of, count }): [string, ReactNode] => [
              `Still coming after ${after} days`,
              of ? `${toShare(count, of)} (${whole(count)} of ${whole(of)} accounts that are old enough)` : `No account is ${after} days old yet`,
            ]),
            ["Newsletter", `${whole(numbers.subscribers)} ${numbers.subscribers === 1 ? "person" : "people"}`],
            ["Applications", `${fresh} new, ${inReview} in review, ${onHold} on hold, ${accepted} accepted, ${declined} declined`],
          ]}
        />
      </Section>
    </>
  );
});
