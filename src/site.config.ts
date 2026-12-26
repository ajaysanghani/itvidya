import "server-only";
import { defineSiteConfig } from "@sasarjan/web-core/config";

/**
 * Settings for the shared SaSarjan ecosystem footer band and the /ecosystem page.
 * Server code only: the config module bundles zod.
 * No CoCreator destination yet, so `cocreator` stays unset and its CTA is hidden.
 */
export const sharedSite = defineSiteConfig({
  siteId: "itvidya",
  footer: {
    policyLinks: [{ label: "Source", href: "/source" }],
    launchYear: 2026,
  },
  introduction: {
    ctas: [
      { label: "Begin", href: "/taste", variant: "primary" },
      { label: "Source", href: "/source", variant: "secondary" },
    ],
  },
});
