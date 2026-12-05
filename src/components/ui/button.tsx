import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border font-semibold leading-none tracking-[0.01em] whitespace-nowrap no-underline transition-colors duration-200 ease-soft disabled:cursor-not-allowed disabled:opacity-70 aria-disabled:cursor-not-allowed aria-disabled:opacity-70 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "border-transparent bg-bordeaux-700 text-white shadow-cta hover:bg-bordeaux-800",
        outline: "border-bordeaux-700 bg-transparent text-bordeaux-700 hover:bg-bordeaux-50",
        ghost: "border-transparent bg-transparent text-brown-900 hover:bg-cream-100",
        onDark: "border-transparent bg-cream-50 text-bordeaux-800 hover:bg-white",
        outlineLight: "border-cream-50/55 bg-transparent text-cream-50 hover:bg-cream-50/10",
      },
      size: {
        sm: "min-h-10 px-4 text-[0.9rem]",
        md: "min-h-12 px-6 text-[0.975rem]",
        lg: "min-h-14 px-5 text-[1rem] sm:px-8 sm:text-[1.02rem]",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, block, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}
