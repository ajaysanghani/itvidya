import type { Metadata } from "next";
import { home, site } from "@/content/site";

interface PageMetaInput {
  title: string;
  description: string;
  /** Path beginning with "/", used for the canonical URL. */
  path: string;
  /** Leave out the "| IT Vidya" suffix (used on the home page). */
  absoluteTitle?: boolean;
  /** The page's folder has its own opengraph-image file. */
  ownImage?: boolean;
}

export function absoluteUrl(path: string): string {
  return `${site.url}${path === "/" ? "" : path}`;
}

export function pageMetadata({ title, description, path, absoluteTitle, ownImage }: PageMetaInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${site.name}`;
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: home.headline };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: site.name,
      locale: site.locale,
      type: "website",
      ...(ownImage ? {} : { images: [image] }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(ownImage ? {} : { images: [image.url] }),
    },
  };
}
