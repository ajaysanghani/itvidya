"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ActionForm } from "@/components/forms/action-form";
import { CheckList, PasswordField, SelectField, TextField } from "@/components/forms/fields";
import { PEOPLE, PILLARS } from "@/data/lists";
import { useLang, useText } from "@/i18n/client";
import { deleteAccountSchema, passwordSchema, profileSchema, type ProfileValues } from "@/lib/schemas";
import { changePassword, deleteAccount, saveProfile } from "@/server/actions/account";

export function ProfileForm({ values, submit, saved }: { values: ProfileValues; submit: string; saved: string }) {
  const { forms } = useText();
  const router = useRouter();
  return (
    <ActionForm
      schema={profileSchema}
      defaults={values}
      action={saveProfile}
      onDone={() => {
        toast.success(saved);
        router.refresh();
      }}
      submit={submit}
    >
      <TextField name="name" label={forms.name} autoComplete="name" />
      <SelectField name="person" label={forms.person} optional options={PEOPLE} empty={forms.personNone} />
      <CheckList name="interests" label={forms.interests} options={PILLARS} />
    </ActionForm>
  );
}

export function PasswordForm({ submit, saved }: { submit: string; saved: string }) {
  const { forms } = useText();
  return (
    <ActionForm
      schema={passwordSchema}
      defaults={{ current: "", password: "" }}
      action={changePassword}
      onDone={() => toast.success(saved)}
      submit={submit}
      submitLook="outline"
      clear
    >
      <PasswordField name="current" label={forms.currentPassword} autoComplete="current-password" />
      <PasswordField name="password" label={forms.newPassword} hint={forms.passwordHint} autoComplete="new-password" />
    </ActionForm>
  );
}

export function DeleteForm({ ask, submit }: { ask: string; submit: string }) {
  const { path } = useLang();
  return (
    <ActionForm
      schema={deleteAccountSchema}
      defaults={{ password: "" }}
      action={deleteAccount}
      onDone={() => window.location.assign(path("/"))}
      submit={submit}
      submitLook="danger"
    >
      <PasswordField name="password" label={ask} autoComplete="current-password" />
    </ActionForm>
  );
}
