import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonStyles = cva(
  "inline-flex max-w-full items-center justify-center gap-2 rounded-brand border border-transparent text-center leading-tight font-semibold no-underline transition-colors duration-150 select-none disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:cursor-progress aria-disabled:opacity-70 [&_svg]:size-[1.15em] [&_svg]:shrink-0",
  {
    variants: {
      look: {
        /** The one main action of a page. */
        main: "bg-indigo text-cotton hover:bg-indigo-strong",
        outline: "border-line-strong bg-transparent text-ink hover:border-indigo hover:text-indigo",
        quiet: "bg-transparent text-indigo hover:bg-indigo-wash",
        danger: "bg-madder text-cotton hover:bg-madder/90",
        /** On a cloth: the cloth's text colour as the ground. */
        "on-cloth": "bg-on-ground text-ground hover:bg-knot",
        "outline-on-cloth": "border-on-ground/60 bg-transparent text-on-ground hover:border-on-ground hover:bg-on-ground/10",
      },
      size: {
        normal: "min-h-12 px-5 py-2.5 text-body",
        large: "min-h-14 px-7 py-3 text-lead",
        small: "min-h-10 px-3.5 py-1.5 text-note",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: { look: "main", size: "normal" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonStyles> & { asChild?: boolean };

export function Button({ className, look, size, asChild = false, type, ...props }: ButtonProps) {
  const Tag = asChild ? Slot.Root : "button";
  return <Tag className={cn(buttonStyles({ look, size }), className)} type={asChild ? type : (type ?? "button")} {...props} />;
}
