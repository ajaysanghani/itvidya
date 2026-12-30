"use client";

import { useText, useLang } from "@/i18n/client";
import { applicationSchema } from "@/lib/schemas";
import { apply } from "@/server/actions/forms";
import { ActionForm } from "./action-form";
import { CheckField, TextAreaField, TextField } from "./fields";

export function ApplicationForm({ kind }: { kind: "Contributor" | "Facilitator" }) {
  const { forms } = useText();
  const { lang } = useLang();
  return (
    <ActionForm
      schema={applicationSchema}
      defaults={{ name: "", email: "", background: "", expertise: "", experience: "", proposal: "", website: "", consent: false }}
      action={(values, sent) => apply(values, sent, kind, lang)}
      thanks={forms.sentApplication}
      submit={forms.apply}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="name" label={forms.name} autoComplete="name" />
        <TextField name="email" label={forms.email} type="email" autoComplete="email" inputMode="email" />
      </div>
      <TextField name="background" label={forms.background} hint={forms.backgroundHint} />
      <TextField name="expertise" label={forms.expertise} hint={forms.expertiseHint} />
      <TextAreaField name="experience" label={forms.experience} hint={forms.experienceHint} rows={4} />
      <TextAreaField name="proposal" label={kind === "Contributor" ? forms.proposalContributor : forms.proposalFacilitator} rows={5} />
      <TextField name="website" label={forms.website} optional type="url" inputMode="url" placeholder="https://" />
      <CheckField name="consent" label={forms.consent} />
    </ActionForm>
  );
}
