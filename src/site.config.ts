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
    policyLinks: [{ label: "Knowledge Commons Principles", href: "/principles" }],
    launchYear: 2026,
  },
  introduction: {
    ctas: [
      { label: "Explore IT Vidya", href: "/explore", variant: "primary" },
      { label: "Learning journeys", href: "/journeys", variant: "secondary" },
    ],
  },
});
