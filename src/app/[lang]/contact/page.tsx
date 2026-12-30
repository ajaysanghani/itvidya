import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/contact-form";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { contact } = await getText();
  return pageMetadata({ title: contact.title, description: contact.lead, path: "/contact", lang: await currentLang() });
}

export default async function ContactPage() {
  const { contact } = await getText();
  return (
    <PageFrame>
      <PageHeading title={contact.title} lead={contact.lead} />
      <div className="wrap grid gap-x-16 gap-y-12 pb-20 lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] lg:pb-32">
        <ContactForm />
        <aside className="max-w-80 lg:justify-self-end">
          <h2 className="text-title-s">{contact.aside}</h2>
          <p className="mt-2 text-note text-ink-soft">{contact.asideBody}</p>
        </aside>
      </div>
    </PageFrame>
  );
}
