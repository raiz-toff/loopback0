"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface PhaseTabOption {
  value: string;
  label: string;
  done: number;
  inProgress: number;
  total: number;
}

interface PhaseSwitcherProps {
  options: PhaseTabOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

/**
 * Obvious, tactile phase rail for switching between roadmap domains.
 * Shows all phases at once with numbered indices, per-phase mini progress bars,
 * a spring-animated active highlight, and explicit prev/next buttons.
 */
export function PhaseSwitcher({
  options,
  value,
  onValueChange,
  className,
}: PhaseSwitcherProps) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const canPrev = activeIndex > 0;
  const canNext = activeIndex < options.length - 1;

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-5xl items-center gap-2",
        className,
      )}
    >
      {/* Previous phase button */}
      <button
        type="button"
        disabled={!canPrev}
        onClick={() => canPrev && onValueChange(options[activeIndex - 1].value)}
        aria-label="Previous section"
        className="hidden h-10 w-9 shrink-0 items-center justify-center rounded-sm border border-line bg-background text-muted-foreground transition-colors hover:border-border hover:bg-muted/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-30 sm:inline-flex"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {/* Scrollable horizontal phase rail */}
      <div
        role="tablist"
        aria-label="Roadmap sections"
        className="grid flex-1 grid-cols-2 gap-1.5 rounded-md border border-line bg-background p-1.5 lg:grid-cols-4"
      >
        {options.map((opt, idx) => {
          const isSelected = opt.value === value;
          const donePct = opt.total > 0 ? (opt.done / opt.total) * 100 : 0;
          const activePct =
            opt.total > 0 ? (opt.inProgress / opt.total) * 100 : 0;

          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onValueChange(opt.value)}
              className={cn(
                "relative flex flex-col gap-1.5 rounded-sm px-3 py-2 text-left transition-colors focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
                isSelected
                  ? "text-foreground"
                  : "text-muted-foreground hover:bg-muted/35 hover:text-foreground",
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="roadmap-phase-active"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="pointer-events-none absolute inset-0 rounded-sm border border-brand-orange bg-muted/40"
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                <span
                  className={cn(
                    "font-medium",
                    isSelected ? "text-brand-orange" : "text-muted-foreground",
                  )}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-muted-foreground">
                  {opt.done}/{opt.total}
                </span>
              </div>

              <span className="relative z-10 text-xs font-medium leading-snug sm:text-[13px]">
                {opt.label}
              </span>

              {/* Mini per-phase completion bar */}
              <div className="relative z-10 flex h-1 w-full overflow-hidden rounded-xs bg-muted">
                {donePct > 0 && (
                  <span
                    className="h-full bg-brand-green"
                    style={{ width: `${donePct}%` }}
                  />
                )}
                {activePct > 0 && (
                  <span
                    className="h-full bg-brand-orange"
                    style={{ width: `${activePct}%` }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Next phase button */}
      <button
        type="button"
        disabled={!canNext}
        onClick={() => canNext && onValueChange(options[activeIndex + 1].value)}
        aria-label="Next section"
        className="hidden h-10 w-9 shrink-0 items-center justify-center rounded-sm border border-line bg-background text-muted-foreground transition-colors hover:border-border hover:bg-muted/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-30 sm:inline-flex"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
