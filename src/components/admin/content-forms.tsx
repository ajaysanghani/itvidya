"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";
import { ActionForm } from "@/components/forms/action-form";
import { CheckField, CheckList, SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { KNOWLEDGE_KINDS, PILLARS } from "@/data/lists";
import {
  articleSchema,
  contributorSchema,
  daySchema,
  domainSchema,
  newDaySchema,
  newProgrammeSchema,
  programmeSchema,
  type ArticleValues,
  type ContributorValues,
  type DayValues,
  type DomainValues,
  type NewProgrammeValues,
  type ProgrammeValues,
} from "@/lib/admin-schemas";
import { addDay, createProgramme, saveArticle, saveContributor, saveDay, saveDomain, saveProgramme } from "@/server/actions/admin";
import { TextEditor } from "./text-editor";

/** The forms for everything that visitors can read. */

type Choice = { value: string; label: string };
interface Options {
  domains: Choice[];
  contributors: Choice[];
}

/** Says that something is not saved yet, and asks before the page is left. */
function Unsaved() {
  const { isDirty, isSubmitting } = useFormContext().formState;
  const open = isDirty && !isSubmitting;
  useEffect(() => {
    if (!open) return;
    const beforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault();
    const beforeLink = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (window.confirm("Your changes are not saved yet. Leave without them?")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", beforeLeaving);
    document.addEventListener("click", beforeLink, true);
    return () => {
      window.removeEventListener("beforeunload", beforeLeaving);
      document.removeEventListener("click", beforeLink, true);
    };
  }, [open]);
  return open ? <p className="text-note text-ink-soft">Not saved yet</p> : null;
}

/** The button stays in view while a long form is filled in. */
const keepInView = "sticky bottom-0 z-10 -mx-1 border-t bg-cotton px-1 py-3.5";

/** What every form here does once it was saved. */
function useSaved(message: string, open?: (id: string) => string) {
  const router = useRouter();
  return (data?: { id: string }) => {
    toast.success(message);
    if (open && data) router.push(open(data.id));
    else router.refresh();
  };
}

function AddressField({ base, slug, fixed }: { base: string; slug: string; fixed: boolean }) {
  if (!fixed) {
    return (
      <TextField
        name="slug"
        label="Address of the page"
        hint={`${base}… Left empty, it is made from the name. Once this is published, the address stays.`}
        optional
        spellCheck={false}
        autoCapitalize="none"
      />
    );
  }
  return (
    <div>
      <p className="font-semibold">Address of the page</p>
      <p className="text-ink-soft wrap-anywhere">
        {base}
        {slug}
      </p>
    </div>
  );
}

const reviewed = "The outside expert who has read and approved this. While it is empty, the page says that no expert has reviewed it yet.";
const drafted = "The page then tells readers that AI helped to write it.";
const twoColumns = "grid gap-x-6 gap-y-1.5 sm:grid-cols-2";

export function NewProgrammeForm() {
  const saved = useSaved("The programme is added as a draft.", (id) => `/admin/programmes/${id}`);
  return (
    <ActionForm<NewProgrammeValues, { id: string }>
      schema={newProgrammeSchema}
      defaults={{ name: "", kind: "Programme", pillar: PILLARS[0] }}
      action={createProgramme}
      onDone={saved}
      submit="Add the programme"
      className="max-w-[34rem]"
    >
      <TextField name="name" label="Name" autoComplete="off" />
      <SelectField name="kind" label="Kind" hint="A challenge is short and free. It gives people a first taste." options={["Programme", "Challenge"]} />
      <SelectField name="pillar" label="Pillar" options={PILLARS} />
    </ActionForm>
  );
}

interface ProgrammeFormProps extends Options {
  id: string;
  values: ProgrammeValues;
  /** The address can no longer be changed. */
  fixed: boolean;
  /** What stands before it. */
  base: string;
  /** The text can only be changed in Notion. */
  locked: boolean;
}

export function ProgrammeForm({ id, values, fixed, base, locked, domains, contributors }: ProgrammeFormProps) {
  return (
    <ActionForm<ProgrammeValues, { id: string }>
      schema={programmeSchema}
      defaults={values}
      action={(sent) => saveProgramme(id, sent)}
      onDone={useSaved("The programme is saved.")}
      submit="Save the programme"
      aside={<Unsaved />}
      footerClass={keepInView}
    >
      <TextField name="name" label="Name" autoComplete="off" />
      <TextAreaField name="summary" label="Summary" hint="One or two sentences, for lists and search engines." rows={3} />
      {!locked && <TextEditor name="introduction" label="Introduction" hint="The longer text on the page of the programme." rows={8} />}
      <TextAreaField name="objectives" label="What people will learn" hint="One on each line." rows={5} />
      <TextAreaField name="audience" label="Who it is for" rows={2} />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField name="kind" label="Kind" options={["Programme", "Challenge"]} />
        <TextField name="price" label="Price in rupees" inputMode="numeric" autoComplete="off" />
      </div>
      <SelectField name="pillar" label="Pillar" options={PILLARS} />
      <CheckList name="domains" label="Domains" options={domains} listClass={twoColumns} />
      <CheckList name="contributors" label="Written by" options={contributors} />
      <TextField name="reviewedBy" label="Reviewed by" hint={reviewed} optional autoComplete="off" />
      <CheckField name="aiDraft" label="Drafted with the help of AI" hint={drafted} />
      <CheckField name="featured" label="Show it on the home page" />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="order" label="Place in lists" hint="1 comes first." inputMode="numeric" optional autoComplete="off" />
      </div>
      <AddressField base={base} slug={values.slug} fixed={fixed} />
    </ActionForm>
  );
}

export function NewDayForm({ programme }: { programme: string }) {
  const saved = useSaved("The day is added as a draft.", (id) => `/admin/programmes/${programme}/${id}`);
  return (
    <ActionForm<{ name: string }, { id: string }>
      schema={newDaySchema}
      defaults={{ name: "" }}
      action={(sent) => addDay(programme, sent)}
      onDone={saved}
      submit="Add a day"
      submitLook="outline"
      className="max-w-[34rem] space-y-4"
    >
      <TextField name="name" label="What the new day is about" autoComplete="off" />
    </ActionForm>
  );
}

export function DayForm({ id, values, files, locked }: { id: string; values: DayValues; files: string[]; locked: boolean }) {
  const shared = { files, place: { table: "modules" as const, id } };
  return (
    <ActionForm<DayValues, { id: string }>
      schema={daySchema}
      defaults={values}
      action={(sent) => saveDay(id, sent)}
      onDone={useSaved("The day is saved.")}
      submit="Save the day"
      aside={<Unsaved />}
      footerClass={keepInView}
    >
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <TextField name="name" label="Name" autoComplete="off" />
        <TextField name="minutes" label="Minutes" inputMode="numeric" autoComplete="off" />
      </div>
      <TextAreaField name="objective" label="Learning objective" hint="What someone can do after this day." rows={2} />
      {!locked && (
        <>
          <TextEditor name="introduction" label="Introduction" rows={5} {...shared} />
          <TextEditor name="reading" label="Reading" rows={14} {...shared} />
          <TextEditor name="media" label="Watch or listen" hint="The address of a video on YouTube or Vimeo, on a line of its own, or a sound file from below." rows={3} optional {...shared} />
          <TextEditor name="example" label="Real-life example" rows={8} {...shared} />
          <TextEditor name="reflect" label="Reflection questions" rows={5} {...shared} />
          <TextEditor name="practise" label="Practical activity" rows={6} {...shared} />
          <TextEditor name="journal" label="Journal prompt" hint="What to write about. The box to write in follows by itself." rows={3} {...shared} />
        </>
      )}
    </ActionForm>
  );
}

export function DomainForm({ id, values, fixed, base }: { id: string | null; values: DomainValues; fixed: boolean; base: string }) {
  const saved = useSaved(id ? "The domain is saved." : "The domain is added as a draft.", id ? undefined : (added) => `/admin/domains/${added}`);
  return (
    <ActionForm<DomainValues, { id: string }>
      schema={domainSchema}
      defaults={values}
      action={(sent) => saveDomain(id, sent)}
      onDone={saved}
      submit={id ? "Save the domain" : "Add the domain"}
      aside={<Unsaved />}
      className="max-w-[40rem]"
    >
      <TextField name="name" label="Name" autoComplete="off" />
      <SelectField name="pillar" label="Pillar" options={PILLARS} />
      <TextAreaField name="summary" label="Summary" hint="One or two sentences on what people learn here." rows={3} />
      <TextField name="order" label="Place in lists" hint="1 comes first." inputMode="numeric" optional autoComplete="off" />
      <AddressField base={base} slug={values.slug} fixed={fixed} />
    </ActionForm>
  );
}

export function ContributorForm({ id, values, fixed, base }: { id: string | null; values: ContributorValues; fixed: boolean; base: string }) {
  const saved = useSaved(id ? "The profile is saved." : "The profile is added as a draft.", id ? undefined : (added) => `/admin/contributors/${added}`);
  return (
    <ActionForm<ContributorValues, { id: string }>
      schema={contributorSchema}
      defaults={values}
      action={(sent) => saveContributor(id, sent)}
      onDone={saved}
      submit={id ? "Save the profile" : "Add the profile"}
      aside={<Unsaved />}
      className="max-w-[40rem]"
    >
      <TextField name="name" label="Name" autoComplete="off" />
      <TextField name="work" label="What they do" hint="A short line, such as Clinical psychologist, Ahmedabad." autoComplete="off" />
      <TextAreaField name="about" label="About them" rows={6} />
      <TextField name="website" label="Website or profile" type="url" placeholder="https://" optional autoComplete="off" />
      <TextField name="order" label="Place in lists" hint="1 comes first." inputMode="numeric" optional autoComplete="off" />
      <AddressField base={base} slug={values.slug} fixed={fixed} />
    </ActionForm>
  );
}

interface ArticleFormProps extends Options {
  id: string | null;
  values: ArticleValues;
  fixed: boolean;
  base: string;
  files: string[];
  locked: boolean;
}

export function ArticleForm({ id, values, fixed, base, domains, contributors, files, locked }: ArticleFormProps) {
  const saved = useSaved(id ? "The article is saved." : "The article is added as a draft.", id ? undefined : (added) => `/admin/articles/${added}`);
  return (
    <ActionForm<ArticleValues, { id: string }>
      schema={articleSchema}
      defaults={values}
      action={(sent) => saveArticle(id, sent)}
      onDone={saved}
      submit={id ? "Save the article" : "Add the article"}
      aside={<Unsaved />}
      footerClass={keepInView}
    >
      <TextField name="name" label="Title" autoComplete="off" />
      <TextAreaField name="summary" label="Summary" hint="One or two sentences, for lists and search engines." rows={3} />
      {!locked && <TextEditor name="body" label="Text" rows={18} files={files} place={id ? { table: "articles", id } : undefined} />}
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField name="kind" label="Kind" options={["Article", "Video", "Audio", "Download"]} />
        <TextField name="minutes" label="Minutes to read, watch or hear" inputMode="numeric" optional autoComplete="off" />
      </div>
      <TextField name="link" label="Link" hint="For a video or recording elsewhere, or the source." type="url" placeholder="https://" optional autoComplete="off" />
      <SelectField name="pillar" label="Pillar" options={PILLARS} />
      <CheckList name="domains" label="Domains" options={domains} listClass={twoColumns} />
      <CheckList name="knowledge" label="Kinds of knowledge in it" options={KNOWLEDGE_KINDS} listClass={twoColumns} />
      <CheckList name="contributors" label="Written by" options={contributors} />
      <TextField name="reviewedBy" label="Reviewed by" hint={reviewed} optional autoComplete="off" />
      <CheckField name="aiDraft" label="Drafted with the help of AI" hint={drafted} />
      <CheckField name="featured" label="Show it on the home page" />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="publishedOn" label="Date on the page" hint="Left empty, it is the day of publishing." type="date" optional />
      </div>
      <AddressField base={base} slug={values.slug} fixed={fixed} />
    </ActionForm>
  );
}
