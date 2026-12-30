import type { Metadata } from "next";
import Link from "next/link";
import { adminPage, Empty, Heading, RowName, Section, Status, Table } from "@/components/admin/frame";
import { CheckPayment } from "@/components/admin/office-forms";
import { Button } from "@/components/ui/button";
import { longDate, price } from "@/lib/format";
import { listProgrammes } from "@/server/admin/content";
import { listCoupons, listPayments, ROWS_SHOWN } from "@/server/admin/office";
import { paymentMode } from "@/server/payments/gateway";

export const metadata: Metadata = { title: "Payments" };

const modes = {
  razorpay: "Payments go through Razorpay.",
  test: "This is the test gateway of a developer's computer. No money moves.",
  free: "Payments are switched off, and every programme is free.",
  off: "Razorpay is not connected yet, so paid programmes cannot be bought.",
};

export default adminPage(async () => {
  const [payments, coupons, programmes] = await Promise.all([listPayments(), listCoupons(), listProgrammes()]);
  const nameOf = new Map(programmes.map(({ row }) => [row.id, row.name]));
  const mode = paymentMode();
  return (
    <>
      <Heading title="Payments" note={`${modes[mode]} Refunds are made in the Razorpay dashboard. The site then notes them here and closes the programme.`} />
      <Section wide title="Orders">
        {payments.length ? (
          <>
            <Table
              label="Orders"
              columns={[{ label: "Programme" }, { label: "Amount", figure: true }, { label: "Coupon", wide: true }, { label: "Date", wide: true }, { label: "Status" }, { label: <span className="sr-only">Change</span>, wide: true }]}
              rows={payments.map((row) => ({
                key: row.id,
                cells: [
                  row.learner[0] ? (
                    <RowName key="name" href={`/admin/people/${row.learner[0]}`} note={row.order}>
                      {nameOf.get(row.programme[0]) ?? "A programme that is gone"}
                    </RowName>
                  ) : (
                    <span key="name">
                      {nameOf.get(row.programme[0]) ?? "A programme that is gone"}
                      <span className="block text-small text-ink-soft">{row.order}, a deleted account</span>
                    </span>
                  ),
                  price(row.amount ?? 0),
                  row.coupon,
                  longDate(row.paidOn ?? row.createdAt),
                  <Status key="status">{row.status === "Created" ? "Not paid" : (row.status ?? "Not paid")}</Status>,
                  mode === "razorpay" && (row.status === "Created" || row.status === "Failed") && <CheckPayment key="check" id={row.id} />,
                ],
              }))}
            />
            {payments.length >= ROWS_SHOWN && <p className="mt-5 text-note text-ink-soft">These are the newest {ROWS_SHOWN}. All of them are in Notion.</p>}
          </>
        ) : (
          <Empty>There are no orders yet.</Empty>
        )}
      </Section>
      <Section wide title="Coupons" note="Codes that lower the price. People type them in before they pay.">
        {coupons.length > 0 && (
          <Table
            label="Coupons"
            columns={[{ label: "Code" }, { label: "Takes off" }, { label: "For", wide: true }, { label: "Used", figure: true, wide: true }, { label: "Last day", wide: true }, { label: "Status" }]}
            rows={coupons.map((row) => ({
              key: row.id,
              cells: [
                <RowName key="code" href={`/admin/payments/coupons/${row.id}`}>
                  {row.code}
                </RowName>,
                row.kind === "Percent" ? `${row.value ?? 0}%` : price(row.value ?? 0),
                row.programme[0] ? (nameOf.get(row.programme[0]) ?? "A programme that is gone") : "Every programme",
                row.limit ? `${row.used ?? 0} of ${row.limit}` : String(row.used ?? 0),
                row.endsOn ? longDate(row.endsOn) : "None",
                <Status key="status">{row.active ? "Active" : "Off"}</Status>,
              ],
            }))}
          />
        )}
        <Button asChild look="outline" className="mt-6">
          <Link href="/admin/payments/coupons/new">Add a coupon</Link>
        </Button>
      </Section>
    </>
  );
});
