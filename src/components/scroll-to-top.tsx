"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { useIsScrolled } from "@/hooks/use-is-scrolled";
import { useClickSound } from "@/hooks/use-click-sound";
import { haptic } from "@/lib/haptic";
import Tooltip from "@/components/tooltip";

export function ScrollToTop({
  className,
  ...props
}: React.ComponentProps<"button">) {
  // Docs pages carry Flux's bottom panel on phones and blog posts the floating
  // TOC panel; keep the button off both.
  const pathname = usePathname() ?? "/";
  const onDocs = pathname.startsWith("/docs") || pathname.startsWith("/blog");
  const visible = useIsScrolled() === true;
  const [scrollDirection, setScrollDirection] = useState<"up" | "down">("down");
  const [click] = useClickSound();

  useEffect(() => {
    let lastY = typeof window !== "undefined" ? window.scrollY : 0;
    const onScroll = () => {
      const curY = window.scrollY;
      setScrollDirection(curY > lastY ? "down" : "up");
      lastY = curY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleClick = () => {
    click();
    haptic();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Tooltip
      label="Scroll to top"
      side="top"
      align="end"
      className={cn(
        "fixed right-4 bottom-[calc(var(--ds-tabs-height,57px)+0.75rem+env(safe-area-inset-bottom,0px))] z-50 sm:bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] lg:right-8",
        onDocs && "max-sm:hidden",
        !visible && "pointer-events-none"
      )}
    >
      <button
        type="button"
        data-visible={visible}
        data-scroll-direction={scrollDirection}
        aria-label="Scroll to top"
        tabIndex={visible ? 0 : -1}
        onClick={handleClick}
        className={cn(
          "flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground shadow-2xs select-none",
          "transition-[background-color,opacity,visibility,transform] duration-250 hover:bg-muted active:scale-[0.96]",
          "data-[scroll-direction=down]:opacity-30 data-[scroll-direction=up]:opacity-100 hover:opacity-100",
          visible
            ? "visible translate-y-0 opacity-100"
            : "pointer-events-none invisible translate-y-1 opacity-0",
          className
        )}
        {...props}
      >
        <ArrowUpIcon className="size-4" strokeWidth={1.75} />
      </button>
    </Tooltip>
  );
}

export default ScrollToTop;
