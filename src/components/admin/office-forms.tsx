"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ActionForm } from "@/components/forms/action-form";
import { CheckField, SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Confirm } from "@/components/ui/confirm";
import { Select } from "@/components/ui/input";
import { APPLICATION_STATUSES, ROLES, type Role } from "@/data/lists";
import { couponSchema, reviewSchema, type CouponValues, type ReviewValues } from "@/lib/admin-schemas";
import { checkPayment, giveProgramme, reviewApplication, saveCoupon, setRole } from "@/server/actions/admin";
import { useAct } from "./act";

/** The forms for people, applications and coupons. */

export function RoleForm({ id, name, role }: { id: string; name: string; role: Role }) {
  const { act, busy } = useAct();
  const [wanted, setWanted] = useState(role);
  const save = () => act(() => setRole(id, wanted), { done: `${name} is now: ${wanted}.` });
  const button = (onClick?: () => void) => (
    <Button look="outline" disabled={busy || wanted === role} onClick={onClick}>
      Save the role
    </Button>
  );
  return (
    <div className="flex flex-wrap gap-3">
      <Select aria-label="Role" value={wanted} onChange={(event) => setWanted(event.target.value as Role)} className="w-56">
        {ROLES.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </Select>
      {wanted === "Administrator" ? (
        <Confirm
          title={`Make ${name} an administrator?`}
          body="Administrators can change all content and see everyone's name, email address, enrolments and payments. They cannot open journals."
          yes="Make administrator"
          no="Cancel"
          look="main"
          onYes={save}
        >
          {button()}
        </Confirm>
      ) : (
        button(save)
      )}
    </div>
  );
}

export function GiveForm({ id, programmes }: { id: string; programmes: { slug: string; name: string }[] }) {
  const { act, busy } = useAct();
  const [slug, setSlug] = useState("");
  const programme = programmes.find((item) => item.slug === slug);
  return (
    <div className="flex flex-wrap gap-3">
      <Select aria-label="Programme to open" value={slug} onChange={(event) => setSlug(event.target.value)} className="w-72">
        <option value="">Choose a programme</option>
        {programmes.map((item) => (
          <option key={item.slug} value={item.slug}>
            {item.name}
          </option>
        ))}
      </Select>
      <Button
        look="outline"
        disabled={busy || !programme}
        onClick={() => programme && act(() => giveProgramme(id, slug), { done: `${programme.name} is open for them.`, onDone: () => setSlug("") })}
      >
        Open it for free
      </Button>
    </div>
  );
}

export function ReviewForm({ id, values }: { id: string; values: ReviewValues }) {
  const router = useRouter();
  return (
    <ActionForm<ReviewValues, { id: string }>
      schema={reviewSchema}
      defaults={values}
      action={(sent) => reviewApplication(id, sent)}
      onDone={() => {
        toast.success("The application is saved.");
        router.refresh();
      }}
      submit="Save"
      className="max-w-[40rem]"
    >
      <SelectField name="status" label="Status" options={APPLICATION_STATUSES} className="max-w-72" />
      <TextAreaField name="notes" label="Notes for the team" hint="The applicant does not see these." rows={5} />
    </ActionForm>
  );
}

export function CouponForm({ id, values, programmes }: { id: string | null; values: CouponValues; programmes: { value: string; label: string }[] }) {
  const router = useRouter();
  return (
    <ActionForm<CouponValues, { id: string }>
      schema={couponSchema}
      defaults={values}
      action={(sent) => saveCoupon(id, sent)}
      onDone={() => {
        toast.success(id ? "The coupon is saved." : "The coupon is added.");
        router.push("/admin/payments");
      }}
      submit={id ? "Save the coupon" : "Add the coupon"}
      className="max-w-[40rem]"
    >
      <TextField name="code" label="Code" hint="Letters, numbers and hyphens, such as DIWALI-20." autoComplete="off" autoCapitalize="characters" spellCheck={false} className="max-w-80" />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField
          name="kind"
          label="It takes off"
          options={[
            { value: "Percent", label: "A percentage of the price" },
            { value: "Rupees", label: "An amount in rupees" },
          ]}
        />
        <TextField name="value" label="How much" hint="100 percent makes a programme free." inputMode="numeric" autoComplete="off" />
      </div>
      <SelectField name="programme" label="For which programme" options={programmes} empty="Every programme" />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="endsOn" label="Last day" type="date" optional />
        <TextField name="limit" label="How often it can be used" inputMode="numeric" optional autoComplete="off" />
      </div>
      <CheckField name="active" label="People can use it" />
    </ActionForm>
  );
}

/** Asks Razorpay whether an order was paid after all. */
export function CheckPayment({ id }: { id: string }) {
  const { act, busy } = useAct();
  return (
    <Button
      look="quiet"
      size="small"
      disabled={busy}
      onClick={() =>
        act(() => checkPayment(id), {
          onDone: (data) => (data?.paid ? toast.success("It was paid. The programme is open now.") : toast("Razorpay has no payment for this order.")),
        })
      }
    >
      Check again
    </Button>
  );
}
