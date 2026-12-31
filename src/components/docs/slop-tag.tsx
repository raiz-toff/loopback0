import { Sparkles, Wrench } from "lucide-react";
import { cn } from "@/lib/cn";

export type SlopTagKind = "image" | "work";

export interface SlopTagProps {
  /** Preset wording & icon (`"image"` by default, or `"work"` for scrappy scripts/tools). */
  kind?: SlopTagKind;
  /** Optional custom text override. */
  label?: string;
  /** Render inline inside a line instead of as a compact block row above an image/code fence. */
  inline?: boolean;
  className?: string;
}

const DEFAULT_LABELS: Record<SlopTagKind, string> = {
  image: "image created by AI · you might find it sloppy",
  work: "sloppy but stable · you might find it sloppy",
};

/**
 * Compact dashed-border pure-neutral monospace disclaimer chip for AI-generated
 * diagrams/graphics or scrappy-but-working tools (`<SlopTag />` in MDX).
 */
export function SlopTag({
  kind = "image",
  label,
  inline = false,
  className,
}: SlopTagProps) {
  const Icon = kind === "work" ? Wrench : Sparkles;
  const text = label ?? DEFAULT_LABELS[kind];

  const chip = (
    <span
      data-slot="slop-tag"
      className={cn(
        "not-prose inline-flex h-5 items-center gap-1.5 rounded-sm border border-dashed border-border bg-muted/45 px-2 font-mono text-[11px] leading-none text-muted-foreground",
        className
      )}
    >
      <Icon aria-hidden className="size-2.5 shrink-0" />
      <span>{text}</span>
    </span>
  );

  if (inline) return chip;

  return (
    <div className="not-prose mt-5 mb-1.5 flex flex-wrap items-center [&+*_img]:!mt-0 [&+img]:!mt-0 [&+p]:!mt-0 [&+p_img]:!mt-0">
      {chip}
    </div>
  );
}
