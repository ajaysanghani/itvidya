import type { Metadata } from "next";
import Link from "next/link";
import { IntroductionPage, introductionMetadata } from "@sasarjan/web-core";
import { sharedSite } from "@/site.config";

// introductionMetadata is plain data ({ title, description }). The title is absolute so the site's
// "%s · IT Vidya" template doesn't make it overlong.
export const metadata: Metadata = {
  ...introductionMetadata,
  title: { absolute: introductionMetadata.title },
  alternates: { canonical: "/ecosystem" },
};

export default function EcosystemPage() {
  return (
    <div className="ecosystem">
      <IntroductionPage site={sharedSite} linkComponent={Link} as="div" />
    </div>
  );
}
