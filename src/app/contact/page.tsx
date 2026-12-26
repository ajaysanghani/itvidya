import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { PageFrame } from "@/components/page-frame";
import { Text } from "@/components/text";
import { contact, site } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: contact.heading, description: contact.text, path: "/contact" });

export default function ContactPage() {
  return (
    <PageFrame>
      <div className="plain">
        <h1 className="question">{contact.heading}</h1>
        <p className="invitation">{contact.text}</p>
        <div className="contact">
          {/* The form reads ?topic= from the address, so it is filled in by the browser. */}
          <Suspense fallback={<div className="form-space" />}>
            <ContactForm />
          </Suspense>
          <aside id="privacy">
            <h2>{contact.privacy.heading}</h2>
            <p>
              <Text>{contact.privacy.text}</Text>
            </p>
            {site.contactEmail && (
              <p>
                <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
              </p>
            )}
          </aside>
        </div>
      </div>
    </PageFrame>
  );
}
