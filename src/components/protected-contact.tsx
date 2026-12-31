"use client";

import { useState } from "react";
import { playCopySuccessSound } from "@/lib/soundcn/sound-engine";
import { haptic } from "@/lib/haptic";
import { getContactEmail } from "@/lib/contact";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import Tooltip from "@/components/tooltip";
import { CopiedNote } from "@/components/copied-note";

/**
 * Email contact that never puts the address in the page until a person asks.
 *
 * The HTML and JavaScript hold no address (plain, encoded or otherwise). A
 * click fetches it from `POST /api/contact` (see `getContactEmail`), then:
 * - `reveal` (default): shows the address as a mailto link with a copy button;
 * - `mailto`: opens the mail app straight away (for inline "say hello" links).
 *
 * @param label - Button text before the click.
 * @param action - What the click does once the address arrives.
 * @param showCopy - Show the copy button after revealing.
 */
export function ProtectedEmail({
  className,
  label = "show email",
  action = "reveal",
  showCopy = true,
}: {
  className?: string;
  label?: string;
  action?: "reveal" | "mailto";
  showCopy?: boolean;
}) {
  const [email, setEmail] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [copied, setCopied] = useState(false);

  const fetchEmail = async () => {
    setState("loading");
    try {
      const address = await getContactEmail();
      setState("idle");
      if (action === "mailto") window.location.href = `mailto:${address}`;
      else setEmail(address);
    } catch {
      setState("error");
    }
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!email) return;
    try {
      void playCopySuccessSound();
      haptic();
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard refused: the address is visible and selectable
    }
  };

  if (!email) {
    return (
      <button
        type="button"
        onClick={fetchEmail}
        disabled={state === "loading"}
        className={cn("link cursor-pointer text-inherit hover:text-foreground disabled:opacity-60", className)}
        title={state === "error" ? "Couldn't load the address; try LinkedIn" : "Show email address"}
      >
        {state === "error" ? "email unavailable, try LinkedIn" : state === "loading" ? "loading…" : label}
      </button>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5 font-mono group/contact", className)}>
      <a href={`mailto:${email}`} className="link break-all text-inherit hover:text-foreground select-all" title="Send email">
        {email}
      </a>

      {showCopy && (
        <span className="relative inline-flex">
        <CopiedNote show={copied} />
        <Tooltip label="Copy" side="top" className={cn(copied && "[&>[role=tooltip]]:hidden")}>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Copied email address" : "Copy email address"}
            className={cn(
              "inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-all",
              "text-muted-foreground/70 hover:bg-muted hover:text-foreground active:scale-95",
              copied && "text-foreground"
            )}
          >
            {copied ? <CheckIcon className="size-3.5 text-foreground" /> : <CopyIcon className="size-3.5" />}
          </button>
        </Tooltip>
        </span>
      )}
    </span>
  );
}
