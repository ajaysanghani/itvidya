"use client";

import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { Dialog, DropdownMenu } from "radix-ui";
import { useState } from "react";
import { logout } from "@/server/actions/account";
import { useLang, useText } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { CurrentLink } from "./current-link";

/** Loads the home page anew, so that no part of the page still shows the member's menu. */
const leave = async (home: string) => {
  await logout();
  window.location.assign(home);
};

const itemStyle = "block w-full cursor-pointer rounded-brand px-3 py-2 text-left outline-none data-[highlighted]:bg-indigo-wash";

export function AccountMenu() {
  const { nav } = useText();
  const { path } = useLang();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button look="outline" size="small" className="gap-1">
          {nav.you}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-brand border border-line bg-paper p-1.5 text-note shadow-lg shadow-ink/10"
        >
          <DropdownMenu.Item asChild>
            <Link href={path("/dashboard")} className={itemStyle}>
              {nav.dashboard}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link href={path("/journal")} className={itemStyle}>
              {nav.journal}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link href={path("/account")} className={itemStyle}>
              {nav.account}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className="if-admin">
            <Link href="/admin" prefetch={false} className={itemStyle}>
              {nav.admin}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1.5 border-t" />
          <DropdownMenu.Item className={itemStyle} onSelect={() => void leave(path("/"))}>
            {nav.logout}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const { nav, site } = useText();
  const { path } = useLang();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const big = "block py-2.5 font-heading text-title-s";
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button look="quiet" size="small" className="-mr-2 text-ink lg:hidden">
          <Menu aria-hidden="true" />
          {site.menu}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-cotton lg:hidden"
        >
          <div className="wrap flex h-19 shrink-0 items-center justify-between">
            <Dialog.Title className="font-heading text-title-s">{site.menu}</Dialog.Title>
            <Dialog.Close asChild>
              <Button look="quiet" size="small" className="-mr-2 text-ink">
                <X aria-hidden="true" />
                {site.close}
              </Button>
            </Dialog.Close>
          </div>
          <nav aria-label={site.mainNavigation} className="wrap flex grow flex-col pb-10">
            <ul className="divide-y border-y">
              {links.map((link) => (
                <li key={link.href}>
                  <CurrentLink href={link.href} onClick={close} className={`${big} aria-[current]:text-indigo`}>
                    {link.label}
                  </CurrentLink>
                </li>
              ))}
            </ul>
            <ul className="if-member mt-8 divide-y border-y">
              {[
                { href: "/dashboard", label: nav.dashboard },
                { href: "/journal", label: nav.journal },
                { href: "/account", label: nav.account },
              ].map((link) => (
                <li key={link.href}>
                  <CurrentLink href={path(link.href)} onClick={close} className={big}>
                    {link.label}
                  </CurrentLink>
                </li>
              ))}
              <li className="if-admin">
                <Link href="/admin" prefetch={false} className={big}>
                  {nav.admin}
                </Link>
              </li>
            </ul>
            <div className="if-visitor mt-8 grid gap-3">
              <Button asChild size="large">
                <Link href={path("/register")} onClick={close}>
                  {nav.register}
                </Link>
              </Button>
              <Button asChild look="outline" size="large">
                <Link href={path("/login")} onClick={close}>
                  {nav.login}
                </Link>
              </Button>
            </div>
            <Button look="outline" className="if-member mt-6" onClick={() => void leave(path("/"))}>
              {nav.logout}
            </Button>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
