import { cacheLife } from "next/cache";
import { SharedFooter, type SiteConfig } from "@sasarjan/web-core";
import { Link } from "@/components/link";
import { getText } from "@/i18n";
import { sharedSite } from "@/site.config";

/** For the copyright line. Cached, because a page that is built ahead of time may not read the clock itself. */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/**
 * The shared SaSarjan footer with ITVidya's logo and links. Its other settings are in `src/site.config.ts`.
 * `condensed` is for /ecosystem: it leaves out the link to that same page.
 */
export async function SiteFooter({ condensed = false }: { condensed?: boolean }) {
  const { footer, nav } = await getText();
  const site: SiteConfig = {
    ...sharedSite,
    footer: {
      ...sharedSite.footer,
      // Beside the logo, six at most.
      mainLinks: [
        { href: "/explore", label: nav.explore },
        { href: "/explore?show=free", label: footer.challenges },
        { href: "/domains", label: nav.domains },
        { href: "/contributors", label: nav.contributors },
        { href: "/about", label: nav.about },
        { href: "/contact", label: footer.contact },
      ],
      // Under "More".
      siteLinks: [
        { heading: footer.learn, links: [{ href: "/articles", label: footer.articles }] },
        {
          heading: footer.takePart,
          links: [
            { href: "/contribute", label: footer.contribute },
            { href: "/facilitate", label: footer.facilitate },
          ],
        },
        { heading: footer.more, links: [{ href: "/editorial-guidelines", label: footer.guidelines }] },
      ],
      policyLinks: [
        { href: "/privacy", label: footer.privacy },
        { href: "/terms", label: footer.terms },
        { href: "/refunds", label: footer.refunds },
      ],
    },
  };
  return (
    <SharedFooter
      variant="lean"
      site={site}
      linkComponent={Link}
      condensed={condensed}
      year={await currentYear()}
      className="site-footer mt-auto"
    />
  );
}
