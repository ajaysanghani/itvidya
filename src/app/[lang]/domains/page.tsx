import type { Metadata } from "next";
import { pillarCloth } from "@/components/cloths";
import { Link } from "@/components/link";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { PILLARS } from "@/data/lists";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import { getCatalogue } from "@/server/catalogue";

export async function generateMetadata(): Promise<Metadata> {
  const { domains } = await getText();
  return pageMetadata({ title: domains.title, description: domains.lead, path: "/domains", lang: await currentLang() });
}

export default async function DomainsPage() {
  const { domains: text, pillars } = await getText();
  const { domains, programmes, articles } = await getCatalogue(await currentLang());

  return (
    <PageFrame>
      <PageHeading title={text.title} lead={text.lead} />
      <div className="pb-20 lg:pb-32">
        {PILLARS.map((pillar) => (
          <section key={pillar} id={pillars[pillar].slug} className="wrap mt-6 grid gap-x-12 lg:mt-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            <div className="cloth self-start p-6 lg:sticky lg:top-8 lg:min-h-72 lg:p-8" data-cloth={pillarCloth[pillar]}>
              <h2 className="text-title-m">{pillar}</h2>
              <p className="mt-3 text-on-ground-soft">{pillars[pillar].summary}</p>
            </div>
            <ul className="divide-y border-b lg:border-t">
              {domains
                .filter((domain) => domain.pillar === pillar)
                .map((domain) => (
                  <li key={domain.slug} className="group relative py-5 lg:py-6">
                    <h3 className="text-title-s">
                      <Link href={`/domains/${domain.slug}`} className="after:absolute after:inset-0 group-hover:text-indigo">
                        {domain.name}
                      </Link>
                    </h3>
                    <p className="mt-1 max-w-[40rem]">{domain.summary}</p>
                    <p className="mt-1.5 text-note text-ink-soft">
                      {text.count(
                        programmes.filter((programme) => programme.open && programme.domains.includes(domain.slug)).length,
                        articles.filter((article) => article.domains.includes(domain.slug)).length,
                      )}
                    </p>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </PageFrame>
  );
}
