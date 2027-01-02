"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center border border-transparent bg-clip-padding text-xs/relaxed font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity,transform] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 active:scale-[0.975] disabled:pointer-events-none disabled:opacity-[0.38] motion-reduce:transition-none motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:opacity-90",
        outline:
          "border-border bg-card text-foreground hover:bg-muted",
        secondary:
          "bg-muted text-foreground hover:opacity-90",
        destructive:
          "border-[var(--signal-ember)] bg-transparent text-[var(--signal-ember)] hover:bg-[color-mix(in_srgb,var(--signal-ember)_10%,transparent)]",
        ghost:
          "text-muted-foreground hover:bg-muted hover:text-foreground",
        link: "text-link underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-7 gap-1.5 rounded-md px-2.5 text-xs/relaxed [&_svg:not([class*='size-'])]:size-3.5",
        xs: "min-h-6 gap-1 rounded-sm px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-6 gap-1 rounded-md px-2 text-xs/relaxed [&_svg:not([class*='size-'])]:size-3",
        lg: "h-8 gap-1.5 rounded-md px-3 text-xs/relaxed [&_svg:not([class*='size-'])]:size-4",
        icon: "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-xs": "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-6.5 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-8 rounded-md [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
