"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { CONTACT_TOPICS, PROPOSAL_KEY, validateContact, type ContactErrors, type ContactFields } from "@/lib/contact";

const EMPTY: ContactFields = { name: "", email: "", phone: "", topic: "", message: "" };

/** Links across the site can preselect a topic, name a resource, or bring in a prepared proposal. */
function prefill(params: { get(name: string): string | null }) {
  const draft = { ...EMPTY };
  const topic = params.get("topic")?.toLowerCase();
  if (topic) draft.topic = CONTACT_TOPICS.find((t) => t.toLowerCase().startsWith(topic)) ?? "";
  const about = params.get("about");
  if (about && /^[a-z0-9-]{1,100}$/.test(about)) draft.message = `About this page: /knowledge/${about}\n\n`;
  let spent = 0;
  if (params.get("from") === "proposal") {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PROPOSAL_KEY) ?? "{}");
      draft.name = saved.name ?? "";
      draft.email = saved.email ?? "";
      draft.message = saved.message ?? "";
      spent = saved.spent ?? 0;
    } catch {
      // Nothing saved, or storage is blocked: start with an empty form.
    }
  }
  return { draft, spent };
}

export function ContactForm() {
  const params = useSearchParams();
  const [initial] = useState(() => prefill(params));
  const formId = useId();
  const loadedAt = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<ContactFields>(initial.draft);
  const [homepage, setHomepage] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  useEffect(() => {
    loadedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (status === "sent") resultRef.current?.focus();
  }, [status]);

  const set = (k: keyof ContactFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    const checked = validateContact(draft);
    setErrors(checked.errors);
    if (!checked.ok) {
      setStatus("idle");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...checked.fields,
          homepage,
          // Time spent on the proposal form counts, so sending a prepared proposal quickly is not taken for spam.
          elapsed: performance.now() - loadedAt.current + initial.spent,
          page: window.location.pathname,
          referrer: document.referrer,
        }),
      });
      const data = await res.json();
      if (data.errors) setErrors(data.errors);
      if (res.ok && data.ok) {
        try {
          sessionStorage.removeItem(PROPOSAL_KEY);
        } catch {}
      }
      setStatus(res.ok && data.ok ? "sent" : data.errors ? "idle" : "failed");
    } catch {
      setStatus("failed");
    }
  };

  const field = "mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 text-base text-ink placeholder:text-muted focus:border-teal focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-turmeric";
  const label = "text-sm font-semibold text-ink";
  const alert = "rounded-xl border border-clay/40 bg-[#f7e7e1] px-4 py-3 text-sm text-[#7f3a26]";
  const problems = Object.values(errors);
  const invalid = (k: keyof ContactFields) => ({
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${formId}-errors` : undefined,
  });

  if (status === "sent") {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className="card p-6 focus:outline-none sm:p-8">
        <h3 className="text-2xl font-medium">Thank you. Your message has been sent.</h3>
        <p className="mt-3 text-ink-soft">Any reply will come to the email address you gave.</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate aria-busy={status === "sending"} className="card grid gap-6 p-6 sm:p-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${formId}-name`} className={label}>
            Your name <span aria-hidden="true">*</span>
          </label>
          <input id={`${formId}-name`} className={field} value={draft.name} onChange={set("name")} autoComplete="name" required {...invalid("name")} />
        </div>
        <div>
          <label htmlFor={`${formId}-email`} className={label}>
            Email <span aria-hidden="true">*</span>
          </label>
          <input id={`${formId}-email`} type="email" className={field} value={draft.email} onChange={set("email")} autoComplete="email" required {...invalid("email")} />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${formId}-phone`} className={label}>
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id={`${formId}-phone`} type="tel" className={field} value={draft.phone} onChange={set("phone")} autoComplete="tel" {...invalid("phone")} />
        </div>
        <div>
          <label htmlFor={`${formId}-topic`} className={label}>
            Topic <span aria-hidden="true">*</span>
          </label>
          <select id={`${formId}-topic`} className={field} value={draft.topic} onChange={set("topic")} required {...invalid("topic")}>
            <option value="">Choose a topic</option>
            {CONTACT_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor={`${formId}-message`} className={label}>
          Message <span aria-hidden="true">*</span>
        </label>
        <p className="mt-1 text-sm text-muted">Up to 5,000 characters.</p>
        <textarea id={`${formId}-message`} className={`${field} min-h-36`} value={draft.message} onChange={set("message")} required {...invalid("message")} />
      </div>

      {/* Honeypot: people never see or reach this field, so anything in it comes from a bot. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor={`${formId}-homepage`}>Leave this empty</label>
        <input id={`${formId}-homepage`} name="homepage" tabIndex={-1} autoComplete="off" value={homepage} onChange={(e) => setHomepage(e.target.value)} />
      </div>

      {problems.length > 0 && (
        <div id={`${formId}-errors`} role="alert" className={alert}>
          <p className="font-semibold">Please check the following:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {status === "failed" && (
        <div role="alert" className={alert}>
          <p className="font-semibold">Sorry, your message could not be sent.</p>
          <p className="mt-1">What you wrote is still here. Please try again in a few minutes.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary aria-disabled:opacity-60" aria-disabled={status === "sending"}>
          Send message
        </button>
        <p role="status" className="text-sm text-muted">
          {status === "sending" && "Sending your message…"}
        </p>
      </div>
      <p className="text-sm text-muted">
        We use your details only to reply.{" "}
        <a href="#privacy" className="link-quiet text-forest">
          How we handle your message
        </a>
      </p>
    </form>
  );
}
