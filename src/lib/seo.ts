import type { Metadata } from "next";
import { defaultLang, languages, localPath, openLanguages, type Lang } from "@/i18n/config";
import { site } from "@/site";

interface PageMetaInput {
  title: string;
  description: string;
  /** The English path, beginning with "/". The canonical and the other languages' addresses follow from it. */
  path: string;
  lang?: Lang;
  /** Leave out the "| ITVidya" suffix (used on the home page). */
  absoluteTitle?: boolean;
  /** The address of the picture that is shown when someone shares the page. */
  image?: string;
  type?: "website" | "article";
}

export const absoluteUrl = (path: string): string => `${site.url}${path === "/" ? "" : path}`;

export function pageMetadata({
  title,
  description,
  path,
  lang = defaultLang,
  absoluteTitle,
  // LinkedIn and others keep what they once found at an address, even an error. Raise the number to make them look again.
  image = "/share/site/home?v=2",
  type = "website",
}: PageMetaInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${site.name}`;
  const picture = { url: image, width: 1200, height: 630, alt: title };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: localPath(lang, path),
      ...(openLanguages.length > 1 ? { languages: Object.fromEntries(openLanguages.map((l) => [l, localPath(l, path)])) } : {}),
    },
    openGraph: {
      title: fullTitle,
      description,
      url: localPath(lang, path),
      siteName: site.name,
      locale: languages[lang].locale,
      type,
      images: [picture],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [picture.url] },
  };
}

/** Where a page belongs, for search engines. */
export const breadcrumbs = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
});
