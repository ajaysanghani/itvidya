"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore, type ComponentProps } from "react";

const never = () => () => {};

type Props = ComponentProps<typeof Link> & {
  href: string;
  /** Only the page itself counts, not the pages below it. */
  exact?: boolean;
};

/**
 * A link that knows when it points to the page being read. The address is only looked at in the
 * browser, because ready-made pages are drawn under an address of their own.
 */
export function CurrentLink({ exact, ...props }: Props) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <MarkedLink exact={exact} {...props} />
    </Suspense>
  );
}

function MarkedLink({ href, exact, ...props }: Props) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  const pathname = usePathname();
  const above = !exact && href !== "/" && pathname.startsWith(`${href}/`);
  const current = !inBrowser ? undefined : pathname === href ? "page" : above ? "true" : undefined;
  return <Link href={href} aria-current={current} {...props} />;
}
