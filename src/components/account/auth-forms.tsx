"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { PEOPLE, PILLARS } from "@/data/lists";
import { ActionForm } from "@/components/forms/action-form";
import { CheckField, CheckList, PasswordField, SelectField, TextField } from "@/components/forms/fields";
import { useLang, useText } from "@/i18n/client";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "@/lib/schemas";
import { login, register, resetPassword, sendResetLink } from "@/server/actions/account";

const never = () => () => {};
/** Where to go afterwards: the ?next= part of the address. Read in the browser, so the page can be built ahead of time. */
const useNext = () => useSyncExternalStore(never, () => new URLSearchParams(window.location.search).get("next") ?? "", () => "");

/** Loads the next page anew, so that every part of it knows who is logged in. */
const go = (address: string | undefined) => window.location.assign(address ?? "/");

/** A link to the other form that keeps the place to return to. */
export function KeepNext({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const next = useNext();
  return <Link href={next ? `${href}?next=${encodeURIComponent(next)}` : href} {...props} />;
}

export function LoginForm({ submit, forgot }: { submit: string; forgot: string }) {
  const { forms } = useText();
  const { lang, path } = useLang();
  const next = useNext();
  return (
    <ActionForm
      schema={loginSchema}
      defaults={{ email: "", password: "" }}
      action={(values) => login(values, lang, next)}
      onDone={(data) => go(data?.next)}
      submit={submit}
      aside={
        <Link href={path("/forgot-password")} className="link text-note">
          {forgot}
        </Link>
      }
    >
      <TextField name="email" label={forms.email} type="email" autoComplete="email" inputMode="email" />
      <PasswordField name="password" label={forms.password} autoComplete="current-password" />
    </ActionForm>
  );
}

interface RegisterText {
  submit: string;
  agreeBefore: string;
  terms: string;
  and: string;
  privacy: string;
  agreeAfter: string;
  newsletter: string;
}

export function RegisterForm({ text }: { text: RegisterText }) {
  const { forms } = useText();
  const { lang, path } = useLang();
  const next = useNext();
  return (
    <ActionForm
      schema={registerSchema}
      defaults={{ name: "", email: "", password: "", person: "", interests: [], agree: false, newsletter: false }}
      action={(values, sent) => register(values, sent, lang, next)}
      onDone={(data) => go(data?.next)}
      submit={text.submit}
    >
      <TextField name="name" label={forms.name} autoComplete="name" />
      <TextField name="email" label={forms.email} type="email" autoComplete="email" inputMode="email" />
      <PasswordField name="password" label={forms.password} hint={forms.passwordHint} autoComplete="new-password" />
      <SelectField name="person" label={forms.person} optional options={PEOPLE} empty={forms.personNone} />
      <CheckList name="interests" label={forms.interests} options={PILLARS} />
      <div className="space-y-3 border-t pt-6">
        <CheckField
          name="agree"
          label={
            <>
              {text.agreeBefore}
              <Link href={path("/terms")} target="_blank" className="link">
                {text.terms}
              </Link>
              {text.and}
              <Link href={path("/privacy")} target="_blank" className="link">
                {text.privacy}
              </Link>
              {text.agreeAfter}
            </>
          }
        />
        <CheckField name="newsletter" label={text.newsletter} />
      </div>
    </ActionForm>
  );
}

export function ForgotForm({ submit, sent }: { submit: string; sent: string }) {
  const { forms } = useText();
  const { lang } = useLang();
  return (
    <ActionForm schema={forgotSchema} defaults={{ email: "" }} action={(values) => sendResetLink(values, lang)} thanks={sent} submit={submit}>
      <TextField name="email" label={forms.email} type="email" autoComplete="email" inputMode="email" />
    </ActionForm>
  );
}

export function ResetForm({ token, submit }: { token: string; submit: string }) {
  const { forms } = useText();
  const { lang } = useLang();
  return (
    <ActionForm
      schema={resetSchema}
      defaults={{ password: "" }}
      action={(values) => resetPassword(values, token, lang)}
      onDone={(data) => go(data?.next)}
      submit={submit}
    >
      <PasswordField name="password" label={forms.newPassword} hint={forms.passwordHint} autoComplete="new-password" />
    </ActionForm>
  );
}
