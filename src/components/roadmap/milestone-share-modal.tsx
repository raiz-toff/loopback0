"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Copy, Download, X } from "lucide-react";
import { useClickSound } from "@/hooks/use-click-sound";
import type { RoadmapItem } from "@/lib/roadmap/schema";

interface MilestoneShareModalProps {
  trackId: string;
  item: RoadmapItem | null;
  onClose: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.2, 0, 0, 1];

export function MilestoneShareModal({
  trackId,
  item,
  onClose,
}: MilestoneShareModalProps) {
  const [playClick] = useClickSound();
  const { resolvedTheme } = useTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  const theme = resolvedTheme === "dark" ? "dark" : "light";
  const cardUrl = item
    ? `/api/roadmap/card?track=${encodeURIComponent(trackId)}&id=${encodeURIComponent(item.id)}&theme=${theme}`
    : "";

  const milestonePath = item
    ? `/roadmap/m/${encodeURIComponent(item.id)}`
    : "";

  const handleCopy = async () => {
    if (!item) return;
    playClick();
    const url = `${window.location.origin}${milestonePath}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-secure context; ignore gracefully
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="share-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            key="share-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Share milestone ${item.title}`}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-md border border-line bg-background shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Share milestone
                </h2>
                <p className="font-mono text-xs text-muted-foreground">
                  {item.title} · 1200×630 live OG card
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onClose();
                }}
                aria-label="Close share dialog"
                className="rounded-lg p-1.5 text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-muted/30 p-5">
              <div className="overflow-hidden rounded-xl bg-muted outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cardUrl}
                  alt={`Milestone card for ${item.title}`}
                  width={1200}
                  height={630}
                  className="aspect-[1200/630] w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border px-5 py-3.5 font-mono text-xs">
              <Link
                href={milestonePath}
                onClick={() => {
                  playClick();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-transparent px-3.5 py-2 font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:bg-fd-accent active:scale-[0.96]"
              >
                Open Milestone Page
                <ArrowUpRight className="h-3.5 w-3.5 text-link" />
              </Link>

              <div className="flex items-center gap-2">
                <a
                  href={cardUrl}
                  download={`milestone-${item.id}.png`}
                  onClick={() => playClick()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-transparent px-3.5 py-2 font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:bg-fd-accent active:scale-[0.96]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save PNG
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-fd-primary px-4 py-2 font-bold text-fd-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.96]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied Link
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
