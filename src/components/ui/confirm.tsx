"use client";

import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "./button";

interface ConfirmProps {
  /** The button that opens the question. */
  children: ReactNode;
  title: ReactNode;
  body: ReactNode;
  /** What happens, as a verb. */
  yes: ReactNode;
  no: ReactNode;
  look?: "main" | "danger";
  onYes: () => void;
}

/** Asks once more before something that is hard to undo. */
export function Confirm({ children, title, body, yes, no, look = "danger", onYes }: ConfirmProps) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{children}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/50" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] -translate-1/2 overflow-y-auto rounded-brand bg-paper p-6">
          <AlertDialog.Title className="font-heading text-title-s">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2">{body}</AlertDialog.Description>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button look="outline">{no}</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button look={look} onClick={onYes}>
                {yes}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
