import "server-only";
import { defineSiteConfig } from "@sasarjan/web-core/config";

/**
 * Settings for the shared SaSarjan footer and the /ecosystem page.
 *
 * Where to change ITVidya's own footer content:
 * - which links: `src/components/site/footer.tsx`; their words: `footer` and `nav` in `src/i18n/en/index.ts`
 * - the line under the logo and the first year of the copyright: here
 * - WhatsApp invite line: here, with `labels: { communityText: "…" }` (the family's line until then)
 * The design, family logos, Bharat SaSarjan banner and WhatsApp link come from web-core.
 *
 * Server code only: the config module bundles zod.
 * No CoCreator destination yet, so `cocreator` stays unset and its CTA is hidden.
 */
export const sharedSite = defineSiteConfig({
  siteId: "itvidya",
  footer: { launchYear: 2026 },
  // The line under this site's logo in the footer. The other six taglines come from web-core.
  ecosystem: {
    overrides: { itvidya: { tagline: "inner technology" } },
  },
  introduction: {
    ctas: [
      { label: "Explore Learning", href: "/explore", variant: "primary" },
      { label: "About ITVidya", href: "/about", variant: "secondary" },
    ],
  },
});
