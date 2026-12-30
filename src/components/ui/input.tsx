import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const box =
  "block w-full rounded-brand border border-line-strong bg-paper px-3.5 text-body text-ink placeholder:text-ink-soft/80 focus-visible:border-indigo focus-visible:outline-2 focus-visible:outline-offset-0 aria-invalid:border-madder aria-invalid:outline-madder disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(box, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(box, "min-h-28 resize-y py-2.5 leading-[1.6]", className)} {...props} />;
}

/** The browser's own list, because phones show it best. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(box, "h-12 pr-2", className)} {...props} />;
}

export function Checkbox({ className, ...props }: ComponentProps<"input">) {
  return <input type="checkbox" className={cn("mt-1 size-5 shrink-0 rounded-brand", className)} {...props} />;
}
