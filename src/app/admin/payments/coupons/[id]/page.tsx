import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminPage, Heading, Status } from "@/components/admin/frame";
import { CouponForm } from "@/components/admin/office-forms";
import { EditInNotion } from "@/components/admin/notion";
import { db } from "@/data";
import type { CouponValues } from "@/lib/admin-schemas";
import { listProgrammes } from "@/server/admin/content";

export const metadata: Metadata = { title: "Coupon" };

const blank: CouponValues = { code: "", kind: "Percent", value: "", programme: "", active: true, endsOn: "", limit: "" };

export default adminPage<PageProps<"/admin/payments/coupons/[id]">>(async ({ params }) => {
  const { id } = await params;
  const [row, programmes] = await Promise.all([id === "new" ? null : (await db()).coupons.get(id), listProgrammes()]);
  if (!row && id !== "new") notFound();
  const paid = programmes.filter(({ row }) => (row.price ?? 0) > 0).map(({ row }) => ({ value: row.id, label: row.name }));
  return (
    <>
      <Heading
        title={row ? row.code : "Add a coupon"}
        back={{ href: "/admin/payments", label: "Payments and coupons" }}
        note={
          row && (
            <>
              <Status>{row.active ? "Active" : "Off"}</Status>
              <span>Used {row.used === 1 ? "once" : `${row.used ?? 0} times`}</span>
              <EditInNotion link={row.link} />
            </>
          )
        }
      />
      <CouponForm
        key={row?.updatedAt}
        id={row?.id ?? null}
        programmes={paid}
        values={
          row
            ? {
                code: row.code,
                kind: row.kind ?? "Percent",
                value: String(row.value ?? ""),
                programme: row.programme[0] ?? "",
                active: row.active,
                endsOn: row.endsOn?.slice(0, 10) ?? "",
                limit: row.limit === null ? "" : String(row.limit),
              }
            : blank
        }
      />
    </>
  );
});
