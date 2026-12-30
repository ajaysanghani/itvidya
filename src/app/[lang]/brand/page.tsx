import type { Metadata } from "next";
import { brand, type Cloth } from "@/brand/brand";
import { contrast } from "@/brand/derive";
import { Logo } from "@/brand/logo";
import { KindOfKnowledge } from "@/components/kind-of-knowledge";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { ClothStrip } from "@/components/strip";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/input";
import { KNOWLEDGE_KINDS } from "@/data/lists";

/** A page for checking the brand after a change. It is in no menu, not in the sitemap and closed to search engines. */
export const metadata: Metadata = { title: "Brand check", robots: { index: false, follow: false } };

const cloths = Object.keys(brand.cloths) as Cloth[];

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-6 border-t py-10">
      <h2 className="text-title-m">{title}</h2>
      {children}
    </section>
  );
}

export default function BrandPage() {
  return (
    <PageFrame>
      <PageHeading title="Brand check" lead="Everything here comes from src/brand/brand.ts. The steps for a change are in src/brand/README.md." />
      <div className="wrap pb-20">
        <Part title="Logo">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-8 border bg-cotton p-8">
              <Logo className="h-15 w-auto" />
              <Logo tagline className="h-20 w-auto" />
            </div>
            <div className="cloth space-y-8 p-8" data-cloth="night">
              <Logo on="dark" className="h-15 w-auto" />
              <Logo on="dark" tagline className="h-20 w-auto" />
            </div>
          </div>
          <div className="flex items-end gap-5">
            {[16, 32, 64, 96].map((size) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={size} src="/icon" alt={`Favicon at ${size} pixels`} width={size} height={size} />
            ))}
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {["site/home", "programme/integral-thinking", "programme/better-relationships"].map((path) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={path} src={`/share/${path}`} alt={`Share image for ${path}`} width={600} height={315} className="w-full" />
            ))}
          </div>
        </Part>

        <Part title="Cloths">
          <p>Text needs a contrast of at least 4.5 to its ground.</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {cloths.map((cloth) => {
              const { ground, text, soft } = brand.cloths[cloth];
              return (
                <div key={cloth} className="cloth p-5" data-cloth={cloth}>
                  <p className="font-heading text-title-s">{cloth}</p>
                  <p>
                    {ground}, text {contrast(text, ground).toFixed(1)}
                  </p>
                  <p className="text-on-ground-soft">Quieter text {contrast(soft, ground).toFixed(1)}</p>
                  <ClothStrip days={3} cloth={cloth} done={new Set([1])} current={2} className="mt-4 -mx-2 bg-transparent bg-none" />
                </div>
              );
            })}
          </div>
        </Part>

        <Part title="Colours of the page">
          <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(brand.colors).map(([name, value]) => (
              <li key={name} className="text-note">
                <span className="block h-14 rounded-brand border" style={{ background: value }} />
                {name}
                <br />
                {value}
              </li>
            ))}
          </ul>
        </Part>

        <Part title="Type">
          <p className="font-heading text-title-xl">{brand.positioning}</p>
          <p className="font-heading text-title-l" lang="hi">
            स्वयं को समझें, जीवन को सार्थक बनाएँ
          </p>
          <p className="font-heading text-title-m">A heading inside a page</p>
          <p className="max-w-[40rem] text-lead">A lead is a little larger than the text that follows it, and says what a page is about.</p>
          <p className="max-w-[40rem]">Ordinary text is set in Mukta, in English and in Hindi. Lines stay shorter than eighty letters.</p>
          <p className="text-note text-ink-soft">Quieter text, for dates and notes.</p>
        </Part>

        <Part title="Buttons, fields and labels">
          <div className="flex flex-wrap gap-4">
            <Button>Main action</Button>
            <Button look="outline">Second action</Button>
            <Button look="quiet">Quiet action</Button>
            <Button look="danger">Delete</Button>
            <Button disabled>Not possible now</Button>
          </div>
          <div className="grid max-w-[40rem] gap-4 sm:grid-cols-2">
            <Input aria-label="A field" defaultValue="Some words" />
            <Input aria-label="A field with a mistake" aria-invalid defaultValue="Something to correct" />
            <Select aria-label="A choice">
              <option>A choice</option>
            </Select>
            <label className="flex items-center gap-3">
              <Checkbox defaultChecked className="mt-0" /> A box to tick
            </label>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {KNOWLEDGE_KINDS.map((kind) => (
              <KindOfKnowledge key={kind} kind={kind} />
            ))}
          </div>
        </Part>
      </div>
    </PageFrame>
  );
}
