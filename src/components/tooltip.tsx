"use client";

import { cn } from "@/lib/cn";

export default function Tooltip({
  label,
  shortcut,
  side = "top",
  align = "center",
  children,
  className,
}: {
  label: React.ReactNode;
  shortcut?: string;
  side?: "top" | "bottom";
  align?: "center" | "start" | "end";
  children: React.ReactNode;
  className?: string;
}) {
  const isTop = side === "top";

  const alignClass =
    align === "start"
      ? "left-0"
      : align === "end"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  const arrowAlignClass =
    align === "start"
      ? "left-3"
      : align === "end"
        ? "right-3"
        : "left-1/2 -translate-x-1/2";

  return (
    <span className={cn("group/tooltip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 flex items-center gap-2.5 rounded-sm bg-foreground px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-background shadow-md select-none",
          "scale-95 opacity-0 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)]",
          "[@media(hover:hover)]:group-hover/tooltip:scale-100 [@media(hover:hover)]:group-hover/tooltip:opacity-100",
          // Keyboard focus only: a mouse click also focuses the button, and focus-within kept
          // the tooltip open after the pointer had left.
          "group-has-[:focus-visible]/tooltip:scale-100 group-has-[:focus-visible]/tooltip:opacity-100",
          "[@media(hover:none)]:hidden",
          alignClass,
          isTop
            ? "bottom-full mb-2 group-hover/tooltip:-translate-y-0.5"
            : "top-full mt-2 group-hover/tooltip:translate-y-0.5"
        )}
      >
        <span>{label}</span>
        {shortcut && (
          <kbd className="pointer-events-none inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-xs bg-background/18 px-1 font-sans text-[11px]/none font-normal tracking-tight text-background shadow-[inset_0_0_1px] shadow-background/25">
            {shortcut}
          </kbd>
        )}
        {/* Pointer arrow */}
        <span
          className={cn(
            "absolute size-2 rotate-45 rounded-[1px] bg-foreground",
            arrowAlignClass,
            isTop ? "top-full -mt-1" : "bottom-full -mb-1"
          )}
          aria-hidden
        />
      </span>
    </span>
  );
}
