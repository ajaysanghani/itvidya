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
    policyLinks: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
    launchYear: 2026,
  },
  introduction: {
    ctas: [
      { label: "Explore Learning", href: "/explore", variant: "primary" },
      { label: "About ITVidya", href: "/about", variant: "secondary" },
    ],
  },
});
