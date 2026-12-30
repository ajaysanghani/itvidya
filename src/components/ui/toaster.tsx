"use client";

import { Toaster as Sonner } from "sonner";

/** Short messages after an action, such as "Your profile is saved." */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "flex w-full items-center gap-3 rounded-brand bg-indigo-deep px-4 py-3 text-note text-cotton shadow-lg shadow-ink/20",
          error: "bg-madder!",
        },
      }}
    />
  );
}
