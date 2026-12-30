"use client";

import { CONTACT_TOPICS } from "@/data/lists";
import { useText } from "@/i18n/client";
import { contactSchema } from "@/lib/schemas";
import { sendMessage } from "@/server/actions/forms";
import { ActionForm } from "./action-form";
import { SelectField, TextAreaField, TextField } from "./fields";

export function ContactForm() {
  const { forms } = useText();
  return (
    <ActionForm
      schema={contactSchema}
      defaults={{ name: "", email: "", phone: "", topic: CONTACT_TOPICS[0], message: "" }}
      action={(values, sent) => sendMessage(values, { ...sent, referrer: document.referrer })}
      thanks={forms.sentMessage}
      submit={forms.send}
    >
      <TextField name="name" label={forms.name} autoComplete="name" />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="email" label={forms.email} type="email" autoComplete="email" inputMode="email" />
        <TextField name="phone" label={forms.phone} optional type="tel" autoComplete="tel" inputMode="tel" />
      </div>
      <SelectField name="topic" label={forms.topic} options={CONTACT_TOPICS} />
      <TextAreaField name="message" label={forms.message} rows={7} />
    </ActionForm>
  );
}
