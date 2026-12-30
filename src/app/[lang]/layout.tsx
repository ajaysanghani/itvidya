import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "@/brand/fonts.css";
import "@sasarjan/web-core/styles.css";
import "../globals.css";
import { brand } from "@/brand/brand";
import { brandVariables, clothRules } from "@/brand/variables";
import { JsonLd } from "@/components/json-ld";
import { KnotShapes } from "@/components/knots";
import { CountVisits } from "@/components/site/count-visits";
import { SiteHeader } from "@/components/site/header";
import { MemberFlag } from "@/components/site/member-flag";
import { Toaster } from "@/components/ui/toaster";
import { textIn } from "@/i18n";
import { LangProvider } from "@/i18n/client";
import { isLang, openLanguages } from "@/i18n/config";
import { site } from "@/site";

export function generateStaticParams() {
  return openLanguages.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const { description } = textIn(isLang(lang) ? lang : "en").site;
  return {
    metadataBase: new URL(site.url),
    title: { default: site.title, template: `%s | ${site.name}` },
    description,
    applicationName: site.name,
    formatDetection: { email: false, telephone: false, address: false },
  };
}

export const viewport: Viewport = { themeColor: brand.colors.cotton, colorScheme: "light" };

/** Pages add the footer themselves, through PageFrame or their own frame. */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang) || !openLanguages.includes(lang)) notFound();
  const text = textIn(lang);
  return (
    <html lang={lang} style={brandVariables} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: clothRules }} />
        <MemberFlag />
      </head>
      <body>
        <a href="#main" className="skip-link">
          {text.site.skip}
        </a>
        <KnotShapes />
        <LangProvider lang={lang}>
          <SiteHeader />
          {children}
          <Toaster />
        </LangProvider>
        <Suspense>
          <CountVisits />
        </Suspense>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": `${site.url}/#website`,
                url: site.url,
                name: site.name,
                description: text.site.description,
                inLanguage: openLanguages,
                publisher: { "@id": `${site.url}/#organization` },
              },
              {
                "@type": "EducationalOrganization",
                "@id": `${site.url}/#organization`,
                name: site.name,
                slogan: brand.positioning,
                url: site.url,
                logo: `${site.url}/apple-icon`,
              },
            ],
          }}
        />
      </body>
    </html>
  );
}
