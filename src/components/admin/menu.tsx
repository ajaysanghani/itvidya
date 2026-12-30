"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";
import { CurrentLink } from "@/components/site/current-link";
import { Button } from "@/components/ui/button";
import { logout } from "@/server/actions/account";

const groups: { title?: string; links: { href: string; label: string }[] }[] = [
  { links: [{ href: "/admin", label: "Overview" }] },
  {
    title: "Content",
    links: [
      { href: "/admin/programmes", label: "Programmes" },
      { href: "/admin/domains", label: "Domains" },
      { href: "/admin/articles", label: "Articles" },
      { href: "/admin/contributors", label: "Contributors" },
    ],
  },
  {
    title: "People",
    links: [
      { href: "/admin/people", label: "Accounts" },
      { href: "/admin/enrolments", label: "Enrolments" },
      { href: "/admin/applications", label: "Applications" },
      { href: "/admin/newsletter", label: "Newsletter" },
    ],
  },
  {
    title: "Site",
    links: [
      { href: "/admin/payments", label: "Payments" },
      { href: "/admin/setup", label: "Setup" },
    ],
  },
];

const leave = async () => {
  await logout();
  window.location.assign("/");
};

function Links({ onChoose }: { onChoose?: () => void }) {
  return (
    <>
      <nav aria-label="Administration" className="space-y-5">
        {groups.map(({ title, links }) => (
          <div key={title ?? "start"}>
            {title && <p className="px-3 pb-1 text-small text-ink-soft">{title}</p>}
            <ul>
              {links.map(({ href, label }) => (
                <li key={href}>
                  <CurrentLink
                    href={href}
                    exact={href === "/admin"}
                    onClick={onChoose}
                    className="block rounded-brand px-3 py-1.5 text-note hover:bg-indigo-wash aria-[current]:bg-indigo-wash aria-[current]:font-semibold aria-[current]:text-indigo"
                  >
                    {label}
                  </CurrentLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-8 border-t pt-4 text-note lg:mt-auto">
        {/* The site has a frame of its own, so this loads it anew. */}
        <Link href="/dashboard" prefetch={false} className="block rounded-brand px-3 py-1.5 hover:bg-indigo-wash">
          Back to the site
        </Link>
        <button type="button" onClick={() => void leave()} className="block w-full rounded-brand px-3 py-1.5 text-left hover:bg-indigo-wash">
          Log out
        </button>
      </div>
    </>
  );
}

export function AdminMenu({ logo }: { logo: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="no-print hidden border-r lg:block">
        <div className="sticky top-0 flex h-dvh flex-col overflow-y-auto px-5 pt-7 pb-5">
          <CurrentLink href="/admin" exact className="mb-8 ml-2 block w-fit rounded-brand p-1">
            {logo}
          </CurrentLink>
          <Links />
        </div>
      </div>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <header className="no-print flex h-17 items-center justify-between border-b px-(--gutter) lg:hidden">
          <CurrentLink href="/admin" exact className="-ml-1 rounded-brand p-1">
            {logo}
          </CurrentLink>
          <Dialog.Trigger asChild>
            <Button look="quiet" size="small" className="-mr-2 text-ink">
              <Menu aria-hidden="true" />
              Menu
            </Button>
          </Dialog.Trigger>
        </header>
        <Dialog.Portal>
          <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50 overflow-y-auto bg-cotton pb-10 lg:hidden">
            <div className="flex h-17 items-center justify-between px-(--gutter)">
              <Dialog.Title className="font-heading text-title-s">Administration</Dialog.Title>
              <Dialog.Close asChild>
                <Button look="quiet" size="small" className="-mr-2 text-ink">
                  <X aria-hidden="true" />
                  Close
                </Button>
              </Dialog.Close>
            </div>
            <div className="px-[calc(var(--gutter)-0.75rem)] pt-2">
              <Links onChoose={() => setOpen(false)} />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
