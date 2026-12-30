import NextLink from "next/link";
import { SharedFooter } from "@sasarjan/web-core";
import { Logo } from "@/brand/logo";
import { Link } from "@/components/link";
import { getText } from "@/i18n";
import { sharedSite } from "@/site.config";

/** `condensed` drops the shared ecosystem tagline and introduction, for /ecosystem, which already shows them. */
export async function SiteFooter({ condensed = false }: { condensed?: boolean }) {
  const { footer, nav, site } = await getText();
  const groups = [
    {
      title: footer.learn,
      links: [
        { href: "/explore", label: nav.explore },
        { href: "/explore?show=free", label: footer.challenges },
        { href: "/domains", label: nav.domains },
        { href: "/articles", label: footer.articles },
      ],
    },
    {
      title: footer.takePart,
      links: [
        { href: "/contributors", label: nav.contributors },
        { href: "/contribute", label: footer.contribute },
        { href: "/facilitate", label: footer.facilitate },
        { href: "/contact", label: footer.contact },
      ],
    },
    {
      title: footer.more,
      links: [
        { href: "/about", label: nav.about },
        { href: "/editorial-guidelines", label: footer.guidelines },
        { href: "/privacy", label: footer.privacy },
        { href: "/terms", label: footer.terms },
        { href: "/refunds", label: footer.refunds },
      ],
    },
  ];
  return (
    <footer className="site-footer cloth mt-auto" data-cloth="night">
      <div className="wrap grid gap-x-10 gap-y-12 pt-16 pb-14 lg:grid-cols-[1.4fr_2fr] lg:pt-20">
        <div>
          <Link href="/" className="inline-block rounded-brand">
            <Logo on="dark" tagline className="h-20 w-auto lg:h-23" />
          </Link>
        </div>
        <nav aria-label={site.footerNavigation} className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <h2 className="text-title-s">{group.title}</h2>
              <ul className="mt-3 space-y-1.5 text-note text-on-ground-soft">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-block py-0.5 hover:text-on-ground hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <SharedFooter variant="band" site={sharedSite} linkComponent={NextLink} condensed={condensed} />
    </footer>
  );
}
