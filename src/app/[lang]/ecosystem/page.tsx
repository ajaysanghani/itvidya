import { IntroductionPage, introductionMetadata } from "@sasarjan/web-core";
import type { Metadata } from "next";
import NextLink from "next/link";
import { PageFrame } from "@/components/site/page-frame";
import { pageMetadata } from "@/lib/seo";
import { sharedSite } from "@/site.config";

export function generateMetadata(): Metadata {
  const { title, description } = introductionMetadata;
  return pageMetadata({ title, description: description ?? "", path: "/ecosystem", absoluteTitle: true });
}

/** The page about the SaSarjan ecosystem, which every site of the family shares. Its text is in @sasarjan/web-core. */
export default function EcosystemPage() {
  return (
    // The page already shows the introduction that the footer band would repeat.
    <PageFrame condensedFooter>
      <IntroductionPage site={sharedSite} linkComponent={NextLink} as="div" />
    </PageFrame>
  );
}
