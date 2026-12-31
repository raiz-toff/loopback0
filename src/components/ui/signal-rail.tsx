import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Centered max-w-3xl (48rem) column framed by Raj's signature PCB
 * Signal + Guard Stitch dual trace (1px solid outer signal + 3px air gap +
 * 1px micro-stitched inner guard trace) with 5x5px square PCB via test-pads
 * pinned right at the 56px sticky navbar junction.
 */
export function SignalRail({
  children,
  className,
  innerClassName,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-screen flex-1 flex-col px-2",
        className
      )}
    >
      <div
        className={cn(
          "signal-guard-rail relative mx-auto flex w-full max-w-3xl flex-1 flex-col",
          innerClassName
        )}
      >
        {/* Sticky 5x5px PCB square via pads right at the 56px navbar-to-rail junction */}
        <div
          aria-hidden
          className="pointer-events-none sticky top-[53.5px] z-[61] -mb-[5px] flex w-full justify-between"
        >
          <span className="size-[5px] border border-foreground/25 bg-background" />
          <span className="size-[5px] border border-foreground/25 bg-background" />
        </div>

        {children}
      </div>
    </div>
  );
}

/**
 * Full-bleed section joint inside a `<SignalRail>` column (bleeds across the
 * horizontal padding `px-4 sm:px-7` to lock into the left/right rails with
 * 5x5px square PCB via test-pads).
 */
export function SignalDivider({
  className,
  bleed = true,
}: {
  className?: string;
  bleed?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(bleed ? "-mx-4 sm:-mx-7" : "w-full", "mb-6", className)}
    >
      <div className="relative">
        <div className="signal-guard-sep w-full" />
        <span className="absolute top-0 left-0 size-[5px] border border-foreground/25 bg-background" />
        <span className="absolute top-0 right-0 size-[5px] border border-foreground/25 bg-background" />
      </div>
    </div>
  );
}
