import type { Metadata, Viewport } from "next";
import "@/brand/fonts.css";
import "@sasarjan/web-core/styles.css";
import "./globals.css";
import { levelColors } from "@/brand/brand";
import { brandVariables } from "@/brand/variables";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/content/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: { siteName: site.name, locale: site.locale, type: "website" },
  twitter: { card: "summary_large_image" },
  formatDetection: { email: false, telephone: false, address: false },
};

export const viewport: Viewport = { themeColor: levelColors(0).background, colorScheme: "light" };

// The header, <main> and footer come from PageFrame, which each page renders with its own level.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" style={brandVariables}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": `${site.url}/#website`,
                url: site.url,
                name: site.name,
                description: site.description,
                inLanguage: ["en", "hi"],
                publisher: { "@id": `${site.url}/#organization` },
              },
              {
                "@type": "Organization",
                "@id": `${site.url}/#organization`,
                name: site.name,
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
