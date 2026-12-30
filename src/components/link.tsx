import NextLink from "next/link";
import type { ComponentProps } from "react";
import { currentLang } from "@/i18n";
import { localPath } from "@/i18n/config";

/** A link to one of our own pages, in the language of the page it stands on. For Server Components. */
export async function Link({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={localPath(await currentLang(), href)} {...props} />;
}
