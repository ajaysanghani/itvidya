"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { menu } from "@/content/site";

/** The two menu links. `logo` is passed in, so the logo itself stays out of the browser's JavaScript. */
export function SiteHeader({ logo }: { logo: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link href="/" className="logo-link" aria-current={pathname === "/" ? "page" : undefined}>
        {logo}
      </Link>
      <nav aria-label="Main">
        <ul>
          {menu.map((item) => (
            <li key={item.href}>
              <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
