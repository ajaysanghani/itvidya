import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@/brand/fonts.css";
import "../globals.css";
import { brand } from "@/brand/brand";
import { Logo } from "@/brand/logo";
import { brandVariables, clothRules } from "@/brand/variables";
import { AdminMenu } from "@/components/admin/menu";
import { KnotShapes } from "@/components/knots";
import { Waiting } from "@/components/site/waiting";
import { Toaster } from "@/components/ui/toaster";
import { LangProvider } from "@/i18n/client";
import { currentAdmin } from "@/server/session";
import { site } from "@/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `Administration | ${site.name}`, template: `%s | ${site.name} administration` },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: brand.colors.cotton, colorScheme: "light" };

/** The menu is only for administrators. Everyone else is sent away by the page itself, see adminPage. */
async function Frame({ children }: { children: ReactNode }) {
  if (!(await currentAdmin())) return children;
  return (
    <div className="grow lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminMenu logo={<Logo className="h-11 w-auto" />} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** The administration is in English only, and has a frame of its own. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" style={brandVariables} data-scroll-behavior="smooth">
      <head>
        <style dangerouslySetInnerHTML={{ __html: clothRules }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to the main part
        </a>
        <KnotShapes />
        <LangProvider lang="en">
          <Suspense fallback={<Waiting />}>
            <Frame>{children}</Frame>
          </Suspense>
          <Toaster />
        </LangProvider>
      </body>
    </html>
  );
}
