"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { getContactEmail } from "@/lib/contact";
import { playCopySuccessSound } from "@/lib/soundcn/sound-engine";
import { haptic } from "@/lib/haptic";

export function ContactDirectActions() {
  const [email, setEmail] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getContactEmail()
      .then((addr) => {
        if (cancelled) return;
        setEmail(addr);
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopy = async () => {
    if (!email) return;
    try {
      void playCopySuccessSound();
      haptic();
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // address remains selectable
    }
  };

  if (status === "error") return null;

  return (
    <div className="mx-auto mt-8 flex w-full max-w-[32rem] items-center justify-center gap-1.5 text-xs text-muted-foreground">
      <span>or email</span>
      {status === "ready" && email ? (
        <>
          <a
            href={`mailto:${email}`}
            className="truncate font-mono text-foreground underline decoration-border underline-offset-4 select-all hover:decoration-foreground"
          >
            {email}
          </a>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Copied email" : "Copy email"}
            title={copied ? "Copied" : "Copy email"}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {copied ? (
              <Check className="size-3 text-foreground" />
            ) : (
              <Copy className="size-3" />
            )}
          </button>
        </>
      ) : (
        <span className="font-mono text-muted-foreground/60">...</span>
      )}
    </div>
  );
}
