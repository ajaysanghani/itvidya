"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { CONTACT_TOPICS, validateContact, type ContactErrors, type ContactFields } from "@/lib/contact";

/** The first topic is chosen to begin with. A link can choose another: /contact?topic=study */
function firstDraft(topic: string | null): ContactFields {
  const asked = topic?.toLowerCase();
  return {
    name: "",
    email: "",
    phone: "",
    topic: (asked && CONTACT_TOPICS.find((t) => t.toLowerCase().startsWith(asked))) || CONTACT_TOPICS[0],
    message: "",
  };
}

export function ContactForm() {
  const params = useSearchParams();
  const formId = useId();
  const loadedAt = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<ContactFields>(() => firstDraft(params.get("topic")));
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
          elapsed: performance.now() - loadedAt.current,
          page: window.location.pathname,
          referrer: document.referrer,
        }),
      });
      const data = await res.json();
      if (data.errors) setErrors(data.errors);
      setStatus(res.ok && data.ok ? "sent" : data.errors ? "idle" : "failed");
    } catch {
      setStatus("failed");
    }
  };

  const problems = Object.values(errors);
  const invalid = (k: keyof ContactFields) => ({
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${formId}-errors` : undefined,
  });

  if (status === "sent") {
    return (
      <div ref={resultRef} tabIndex={-1} role="status">
        <p>Thank you. Your message has been sent.</p>
        <p>Any reply will come to the email address you gave.</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate aria-busy={status === "sending"} className="form">
      <div className="form-pair">
        <div>
          <label htmlFor={`${formId}-name`}>Your name</label>
          <input id={`${formId}-name`} className="field" value={draft.name} onChange={set("name")} autoComplete="name" required {...invalid("name")} />
        </div>
        <div>
          <label htmlFor={`${formId}-email`}>Email</label>
          <input id={`${formId}-email`} type="email" className="field" value={draft.email} onChange={set("email")} autoComplete="email" required {...invalid("email")} />
        </div>
      </div>

      <div className="form-pair">
        <div>
          <label htmlFor={`${formId}-topic`}>Topic</label>
          <select id={`${formId}-topic`} className="field" value={draft.topic} onChange={set("topic")} required {...invalid("topic")}>
            {CONTACT_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${formId}-phone`}>Phone (optional)</label>
          <input id={`${formId}-phone`} type="tel" className="field" value={draft.phone} onChange={set("phone")} autoComplete="tel" {...invalid("phone")} />
        </div>
      </div>

      <div>
        <label htmlFor={`${formId}-message`}>Message</label>
        <textarea id={`${formId}-message`} className="field" value={draft.message} onChange={set("message")} required {...invalid("message")} />
      </div>

      {/* Honeypot: people never see or reach this field, so anything in it comes from a bot. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor={`${formId}-homepage`}>Leave this empty</label>
        <input id={`${formId}-homepage`} name="homepage" tabIndex={-1} autoComplete="off" value={homepage} onChange={(e) => setHomepage(e.target.value)} />
      </div>

      {problems.length > 0 && (
        <div id={`${formId}-errors`} role="alert" className="alert">
          <p>Please check the following:</p>
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {status === "failed" && (
        <div role="alert" className="alert">
          <p>Sorry, your message could not be sent.</p>
          <p>What you wrote is still here. Please try again in a few minutes.</p>
        </div>
      )}

      <div>
        <button type="submit" className="button" aria-disabled={status === "sending"}>
          Send message
        </button>
        <p role="status" className="note">
          {status === "sending" && "Sending your message…"}
        </p>
      </div>
      <p className="note">
        We use your details only to reply. <a href="#privacy">How we handle your message</a>
      </p>
    </form>
  );
}
