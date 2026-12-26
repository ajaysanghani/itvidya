import Link from "next/link";
import { SharedFooter } from "@sasarjan/web-core";
import { Logo } from "@/brand/logo";
import { footerLinks, site } from "@/content/site";
import { sharedSite } from "@/site.config";

/** `condensed` drops the shared ecosystem tagline and introduction, for /ecosystem, which already shows them. */
export function SiteFooter({ condensed = false }: { condensed?: boolean }) {
  return (
    <footer className="site-footer" data-level="4">
      <div className="site-footer-own">
        <Link href="/" className="logo-link">
          <Logo on="dark" />
        </Link>
        <ul>
          <li>© {site.name}</li>
          {footerLinks.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <SharedFooter variant="band" site={sharedSite} linkComponent={Link} condensed={condensed} />
    </footer>
  );
}
