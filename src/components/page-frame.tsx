import { SiteFooter } from "@/components/site-footer";

/**
 * The page's <main> landmark followed by the site footer. Route layouts render it (not the root
 * layout) so /ecosystem can ask for the condensed shared footer band.
 */
export function PageFrame({ children, condensedFooter = false }: { children: React.ReactNode; condensedFooter?: boolean }) {
  return (
    <>
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter condensed={condensedFooter} />
    </>
  );
}
