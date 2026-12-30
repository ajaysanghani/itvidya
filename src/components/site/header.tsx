import NextLink from "next/link";
import { Logo } from "@/brand/logo";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { CurrentLink } from "./current-link";
import { AccountMenu, MobileMenu } from "./menus";

export async function SiteHeader() {
  const text = await getText();
  const lang = await currentLang();
  const links = [
    { href: "/explore", label: text.nav.explore },
    { href: "/domains", label: text.nav.domains },
    { href: "/articles", label: text.nav.articles },
    { href: "/about", label: text.nav.about },
  ].map((link) => ({ ...link, href: localPath(lang, link.href) }));

  return (
    <header className="site-header relative z-40 bg-cotton">
      <div className="wrap flex h-19 items-center gap-6 lg:h-23">
        <Link href="/" className="mr-auto -ml-1 rounded-brand p-1">
          <Logo tagline className="h-13 w-auto lg:h-15" />
        </Link>
        <nav aria-label={text.site.mainNavigation} className="hidden lg:block">
          <ul className="flex gap-7 xl:gap-9">
            {links.map((link) => (
              <li key={link.href}>
                <CurrentLink
                  href={link.href}
                  className="border-b-2 border-transparent py-2 transition-colors hover:border-indigo/40 aria-[current]:border-indigo"
                >
                  {link.label}
                </CurrentLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="if-visitor hidden items-center gap-1.5 sm:flex">
          <Button asChild look="quiet" size="small">
            <Link href="/login">{text.nav.login}</Link>
          </Button>
          <Button asChild size="small">
            <Link href="/register">{text.nav.register}</Link>
          </Button>
        </div>
        <div className="if-member hidden items-center gap-1.5 sm:flex">
          <Button asChild look="quiet" size="small">
            <NextLink href={localPath(lang, "/dashboard")}>{text.nav.dashboard}</NextLink>
          </Button>
          <AccountMenu />
        </div>
        <MobileMenu links={links} />
      </div>
    </header>
  );
}
