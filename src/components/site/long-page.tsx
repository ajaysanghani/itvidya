import type { Metadata } from "next";
import { Prose } from "@/components/prose";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import { getLongPage, type LongPage } from "@/server/pages";
import { PageFrame, PageHeading } from "./page-frame";

export async function longPageMetadata(page: LongPage): Promise<Metadata> {
  const lang = await currentLang();
  const { title, description } = await getLongPage(lang, page);
  return pageMetadata({ title, description, path: `/${page}`, lang });
}

/** A page that is mostly text. The words are in content/pages/. */
export async function LongPageView({ page }: { page: LongPage }) {
  const { title, description, draft, body } = await getLongPage(await currentLang(), page);
  const { site } = await getText();
  return (
    <PageFrame>
      <PageHeading title={title} lead={description} />
      <div className="wrap pb-20 lg:pb-32">
        {draft && <p className="mb-10 max-w-[42rem] border-y py-4 text-note text-ink-soft">{site.draftNotice}</p>}
        <Prose markdown={body} className="max-w-[42rem]" />
      </div>
    </PageFrame>
  );
}
