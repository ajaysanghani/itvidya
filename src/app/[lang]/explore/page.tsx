import type { Metadata } from "next";
import { Filtered } from "@/components/filtered";
import { Link } from "@/components/link";
import { ProgrammeRow } from "@/components/programme-row";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { PILLARS } from "@/data/lists";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import { getCatalogue, getOpenProgrammes } from "@/server/catalogue";

export async function generateMetadata(): Promise<Metadata> {
  const { explore } = await getText();
  return pageMetadata({ title: explore.title, description: explore.description, path: "/explore", lang: await currentLang() });
}

export default async function ExplorePage() {
  const text = await getText();
  const lang = await currentLang();
  const { explore, pillars } = text;
  const programmes = await getOpenProgrammes(lang);
  const { domains } = await getCatalogue(lang);

  return (
    <PageFrame>
      <PageHeading title={explore.title} lead={explore.lead} />
      <section className="wrap pb-20 lg:pb-28">
        <Filtered
          label={explore.filter}
          filters={[
            { id: "all", label: explore.all },
            ...PILLARS.map((pillar) => ({ id: pillars[pillar].slug, label: pillar })),
            { id: "free", label: explore.free },
          ]}
          empty={explore.none}
          className="mt-12 space-y-14 lg:mt-16 lg:space-y-20"
          items={programmes.map((programme) => ({
            id: programme.slug,
            tags: [pillars[programme.pillar].slug, ...(programme.price === 0 ? ["free"] : [])],
            node: <ProgrammeRow programme={programme} heading="h2" />,
          }))}
        />
      </section>

      <section className="border-t bg-paper">
        <div className="wrap band">
          <h2 className="text-title-l">{explore.domains}</h2>
          <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-3">
            {PILLARS.map((pillar) => (
              <div key={pillar}>
                <h3 className="text-title-s">{pillar}</h3>
                <ul className="mt-3 space-y-1.5">
                  {domains
                    .filter((domain) => domain.pillar === pillar)
                    .map((domain) => (
                      <li key={domain.slug}>
                        <Link href={`/domains/${domain.slug}`} className="link">
                          {domain.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
