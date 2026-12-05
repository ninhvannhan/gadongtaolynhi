import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.78rem] leading-[1.3] font-semibold tracking-[0.02em]",
  {
    variants: {
      tone: {
        live: "bg-success-50 text-success-700",
        fresh: "bg-info-50 text-info-700",
        salted: "bg-gold-100 text-gold-700",
        gift: "bg-bordeaux-700 text-cream-50",
        outline: "border border-gold-500 bg-transparent text-gold-700",
        warning: "bg-warning-50 text-warning-700",
      },
    },
    defaultVariants: { tone: "outline" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
