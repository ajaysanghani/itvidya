import type { Level } from "@/brand/brand";
import { Logo } from "@/brand/logo";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** The header, the page and the footer. `level` gives the page that level's colours; 0 is the plain light page. */
export function PageFrame({
  level = 0,
  condensedFooter = false,
  children,
}: {
  level?: Level;
  condensedFooter?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="page" data-level={level}>
        <SiteHeader logo={<Logo on={level === 3 || level === 4 ? "dark" : "light"} />} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <SiteFooter condensed={condensedFooter} />
    </>
  );
}
