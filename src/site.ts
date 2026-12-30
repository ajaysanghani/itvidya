import { brand } from "@/brand/brand";

/** Facts about the site that are the same in every language. */
export const site = {
  name: brand.name,
  title: `${brand.name}: ${brand.positioning}`,
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://itvidya.com").replace(/\/$/, ""),
  /** Shown on the Contact page only when a real, monitored address is set. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
};
