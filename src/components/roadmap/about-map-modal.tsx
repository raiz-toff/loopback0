"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { HandwrittenArrow } from "@/components/handwritten-note";
import { Mark, MarkerText } from "@/components/kokonutui/marker-text";

interface AboutMapModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Personal note pop-up explaining why this roadmap page exists, using
 * Kokonut UI MarkerText annotations and the site's handwritten Caveat motif.
 */
export function AboutMapModal({ open, onClose }: AboutMapModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="about-map-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            key="about-map-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-map-title"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-md border border-line bg-background shadow-2xl"
          >
            {/* Header bar */}
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-xs bg-brand-orange" />
                <h2
                  id="about-map-title"
                  className="font-medium text-foreground"
                >
                  Why this page exists
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close note"
                className="rounded-sm p-1 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-5 px-6 py-6">
              <MarkerText
                show={open}
                gap={240}
                as="p"
                className="text-base leading-relaxed text-foreground sm:text-[17px]"
              >
                My study{" "}
                <Mark type="highlight" color="#D9711F">
                  motivation board
                </Mark>{" "}
                and living{" "}
                <Mark type="underline" color="#2E7D46">
                  mind map
                </Mark>{" "}
                toward{" "}
                <Mark type="circle" color="#D9711F">
                  network engineering
                </Mark>{" "}
                — every cert, lab, and tool tracked in the graph below.
              </MarkerText>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Totally optional to build, way too fun not to. Click any node to
                read my notes and attached labs, or drag the curved dial to
                switch sections.
              </p>

              {/* Handwritten sign-off with arrow */}
              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <HandwrittenArrow className="size-6 -scale-x-100 -rotate-12 text-brand-orange/80" />
                <span className="font-handwritten text-xl/none text-muted-foreground">
                  PVST or STP, I am still spinning
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
