import type { MetadataRoute } from "next";
import { levels } from "@/content/levels";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...levels.map((l) => `/${l.slug}`), "/source", "/contact", "/ecosystem"].map((path) => ({
    url: absoluteUrl(path),
  }));
}
