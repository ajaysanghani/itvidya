import Link from "next/link";
import { Suspense } from "react";
import { ContactChannel } from "@/components/contact-channel";
import { ContactForm } from "@/components/contact-form";
import { PageHeader } from "@/components/ui";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact Us",
  description:
    "Send IT Vidya a message — questions, corrections, contribution ideas, collaboration or feedback from educators and facilitators.",
  path: "/contact",
});

const topics = [
  {
    title: "Question or feedback",
    text: "Anything about IT Vidya, its content or its approach.",
  },
  {
    title: "Correction",
    text: "Errors, unfair summaries or missing perspectives. Please include the page link.",
  },
  {
    title: "Contribution or review",
    text: "Offer to review content, or share an idea. For a detailed idea, prepare a proposal first.",
    href: "/contribute#proposal",
    cta: "Prepare a proposal",
  },
  {
    title: "Educator or facilitator",
    text: "Used IT Vidya with a class or study circle? Tell us how it went.",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact us"
        title="We would love to hear from you."
        lead={
          <p>
            Questions, corrections, ideas and offers of help are all welcome. We are at an early stage, so replies may
            take time.
          </p>
        }
      />
      <div className="container-page grid gap-12 py-14 lg:grid-cols-12 lg:py-16">
        <section aria-labelledby="form-title" className="lg:col-span-7">
          <h2 id="form-title" className="text-3xl font-medium">
            Send us a message
          </h2>
          <p className="mt-2 mb-6 text-ink-soft">
            Your message goes to the IT Vidya team. Fields marked * are required.
          </p>
          <Suspense fallback={<p className="card min-h-[36rem] p-6 text-ink-soft sm:p-8">Loading the contact form…</p>}>
            <ContactForm />
          </Suspense>
        </section>

        <aside className="space-y-8 lg:col-span-5" aria-label="About contacting IT Vidya">
          <div>
            <h2 className="eyebrow">What to write about</h2>
            <ul className="mt-5 space-y-3">
              {topics.map((t) => (
                <li key={t.title} className="card p-5">
                  <h3 className="text-lg font-medium">{t.title}</h3>
                  <p className="mt-1 text-[0.98rem] text-ink-soft">{t.text}</p>
                  {t.href && (
                    <Link href={t.href} className="link-quiet mt-2 inline-block font-semibold text-forest">
                      {t.cta} →
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {site.contact.email && <ContactChannel />}

          <div id="privacy" className="scroll-mt-28 rounded-2xl bg-forest-soft/60 p-6 text-[0.98rem] text-ink-soft">
            <h2 className="text-lg font-medium text-ink">Your privacy</h2>
            <p className="mt-2">
              Messages sent through our form are stored in our Notion workspace and used only to reply. With each
              message we also store the page it was sent from and, if your browser shares it, the page that led you to our
              site. Please don&rsquo;t include sensitive personal information. See our{" "}
              <Link href="/principles#privacy" className="link-quiet text-forest">
                privacy principle
              </Link>
              .
            </p>
          </div>

          <p className="text-sm text-muted">
            Official IT Vidya channels will be listed on this page as they are established. If a channel is not listed
            here, please treat it with caution.
          </p>
        </aside>
      </div>
    </>
  );
}
