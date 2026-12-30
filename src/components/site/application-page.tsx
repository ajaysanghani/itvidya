import { ApplicationForm } from "@/components/forms/application-form";
import { Link } from "@/components/link";
import { getText } from "@/i18n";
import { PageFrame, PageHeading } from "./page-frame";

/** The page to become a contributor and the page to become a facilitator. */
export async function ApplicationPage({ kind }: { kind: "Contributor" | "Facilitator" }) {
  const words = await getText();
  const text = kind === "Contributor" ? words.contribute : words.facilitate;
  const { footer } = words;
  return (
    <PageFrame>
      <PageHeading title={text.title} lead={text.lead} />
      <div className="wrap grid gap-x-16 gap-y-14 pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pb-32">
        <div className="space-y-12">
          <section>
            <h2 className="text-title-m">{text.look}</h2>
            <ul className="mt-4 divide-y border-y">
              {text.points.map((point) => (
                <li key={point} className="py-3">
                  {point}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-title-m">{text.next}</h2>
            <ol className="mt-4 space-y-3">
              {text.steps.map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span className="font-heading text-title-s leading-none text-indigo" aria-hidden="true">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
          <p>
            <Link href="/editorial-guidelines" className="link text-indigo">
              {footer.guidelines}
            </Link>
          </p>
        </div>
        <section className="border bg-paper p-6 sm:p-9">
          <h2 className="mb-6 text-title-m">{text.formTitle}</h2>
          <ApplicationForm kind={kind} />
        </section>
      </div>
    </PageFrame>
  );
}
