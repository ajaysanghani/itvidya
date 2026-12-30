"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { get, useFormContext } from "react-hook-form";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/input";
import { useText } from "@/i18n/client";
import type { ErrorKey } from "@/i18n/en/interactive";

/** Schemas name a message by its key. Anything else is shown as it is. */
export function useErrorText() {
  const { errors } = useText();
  return (message: string | undefined) => (message && message in errors ? errors[message as ErrorKey] : message);
}

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-note font-semibold text-madder">
      {children}
    </p>
  );
}

export interface FieldProps {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
}

/** What a control needs to be connected to its form, its label, its hint and its error. */
export function useField({ name, hint }: Pick<FieldProps, "name" | "hint">) {
  const id = useId();
  const { register, formState } = useFormContext();
  const say = useErrorText();
  const error = say((get(formState.errors, name) as { message?: string } | undefined)?.message);
  const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return {
    id,
    error,
    /** Written into the page as well, so that a form shows its values before its script has loaded. */
    initial: get(formState.defaultValues, name) as string | boolean | undefined,
    control: { id, "aria-invalid": error ? true : undefined, "aria-describedby": described || undefined, ...register(name) },
  };
}

export function Frame({ id, label, hint, optional, error, className, children }: Omit<FieldProps, "name"> & { id: string; error?: string; children: ReactNode }) {
  const { forms } = useText();
  return (
    <div className={className}>
      <label htmlFor={id} className="font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-soft"> {forms.optional}</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-note text-ink-soft">
          {hint}
        </p>
      )}
      <div className="mt-1.5">{children}</div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function TextField({ name, label, hint, optional, className, ...props }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const { id, error, initial, control } = useField({ name, hint });
  return (
    <Frame {...{ id, label, hint, optional, error, className }}>
      <Input defaultValue={initial as string} {...props} {...control} />
    </Frame>
  );
}

export function PasswordField({ name, label, hint, className, ...props }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const { id, error, control } = useField({ name, hint });
  const { forms } = useText();
  const [shown, setShown] = useState(false);
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <div className="relative">
        <Input type={shown ? "text" : "password"} className="pr-20" {...props} {...control} />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-pressed={shown}
          aria-controls={id}
          className="absolute inset-y-1 right-1 rounded-brand px-3 text-note font-semibold text-indigo hover:bg-indigo-wash"
        >
          {shown ? forms.hide : forms.show}
        </button>
      </div>
    </Frame>
  );
}

export function TextAreaField({ name, label, hint, optional, className, ...props }: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const { id, error, initial, control } = useField({ name, hint });
  return (
    <Frame {...{ id, label, hint, optional, error, className }}>
      <Textarea defaultValue={initial as string} {...props} {...control} />
    </Frame>
  );
}

export function SelectField({
  name,
  label,
  hint,
  optional,
  className,
  options,
  empty,
  ...props
}: FieldProps & Omit<ComponentProps<"select">, "name"> & { options: readonly Option[]; empty?: string }) {
  const { id, error, initial, control } = useField({ name, hint });
  return (
    <Frame {...{ id, label, hint, optional, error, className }}>
      <Select defaultValue={initial as string} {...props} {...control}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map(toOption).map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
    </Frame>
  );
}

export function CheckField({ name, label, hint, className }: FieldProps) {
  const { id, error, initial, control } = useField({ name, hint });
  return (
    <div className={className}>
      <div className="flex gap-3">
        <Checkbox defaultChecked={initial === true} {...control} />
        <label htmlFor={id}>{label}</label>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="pl-8 text-note text-ink-soft">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

type Option = string | { value: string; label: string };
const toOption = (option: Option) => (typeof option === "string" ? { value: option, label: option } : option);

/** Several boxes that together make one list. */
export function CheckList({ name, label, hint, options, className, listClass = "space-y-1.5" }: FieldProps & { options: readonly Option[]; listClass?: string }) {
  const { register, formState } = useFormContext();
  const initial = (get(formState.defaultValues, name) as string[] | undefined) ?? [];
  return (
    <fieldset className={className}>
      <legend className="font-semibold">{label}</legend>
      {hint && <p className="text-note text-ink-soft">{hint}</p>}
      <div className={`mt-2 ${listClass}`}>
        {options.map(toOption).map(({ value, label }) => (
          <label key={value} className="flex gap-3">
            <Checkbox value={value} defaultChecked={initial.includes(value)} {...register(name)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
