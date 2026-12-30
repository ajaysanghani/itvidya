import type { MetadataRoute } from "next";
import { localPath, openLanguages } from "@/i18n/config";
import { absoluteUrl } from "@/lib/seo";
import { getCatalogue } from "@/server/catalogue";

const pages = [
  "/",
  "/about",
  "/explore",
  "/domains",
  "/articles",
  "/contributors",
  "/contribute",
  "/facilitate",
  "/editorial-guidelines",
  "/contact",
  "/privacy",
  "/terms",
  "/refunds",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const perLanguage = await Promise.all(
    openLanguages.map(async (lang) => {
      const { programmes, domains, articles } = await getCatalogue(lang);
      return [
        ...pages.map((page) => ({ url: localPath(lang, page) })),
        ...programmes.filter((programme) => programme.open).map((programme) => ({ url: localPath(lang, `/programmes/${programme.slug}`) })),
        ...domains.map((domain) => ({ url: localPath(lang, `/domains/${domain.slug}`) })),
        ...articles.map((article) => ({ url: localPath(lang, `/articles/${article.slug}`), lastModified: article.updatedOn })),
      ];
    }),
  );
  return [...perLanguage.flat(), { url: "/ecosystem" }].map((page) => ({ ...page, url: absoluteUrl(page.url) }));
}
