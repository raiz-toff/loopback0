import { cn } from "@/lib/cn";

/**
 * A handwritten "copied!" that appears beside a copy button for a moment, in the site's
 * handwritten-note style. Place it inside a `relative` wrapper with the button; it is decorative
 * (the button's own label announces the copy).
 *
 * @param show - Whether the copy just happened.
 * @param className - Position overrides (defaults to above the button).
 * @returns The note.
 */
export function CopiedNote({ show, className }: { show: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "copied-note pointer-events-none absolute bottom-full left-1/2 mb-0.5 font-handwritten text-lg/none whitespace-nowrap text-muted-foreground select-none",
        show && "is-shown",
        className,
      )}
    >
      copied!
    </span>
  );
}
