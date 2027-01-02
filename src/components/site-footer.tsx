"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {
  GitHubIcon,
  LinkedInIcon,
  XBrandIcon,
} from "@/components/icons";
import { ProtectedEmail } from "@/components/protected-contact";
import { ResumeDownloadButton } from "@/components/resume-download-button";
import RNMark from "@/components/rn-mark";
import Tooltip from "@/components/tooltip";
import { SignalDivider } from "@/components/ui/signal-rail";
import { identity, links } from "@/data/profile";
import { useClickSound } from "@/hooks/use-click-sound";
import { cn } from "@/lib/cn";
import { githubRepoUrl } from "@/lib/shared";

const FOUR_COL_CELL =
  "flex flex-col gap-1.5 border-border/75 px-4 py-3.5 sm:px-5 max-sm:odd:border-r max-sm:[&:nth-child(-n+2)]:border-b sm:border-r sm:last:border-r-0";
const CELL_LABEL =
  "font-mono text-[10.5px] leading-none text-muted-foreground/80 select-none";
const CELL_LINK =
  "w-fit text-foreground underline decoration-muted-foreground/35 decoration-1 underline-offset-4 transition-colors hover:decoration-foreground";

/**
 * Minimal collapsible 2×4 hairline box footer inside the `max-w-3xl`
 * `Signal + Guard Stitch` rail.
 *
 * Pass `embedded` when rendered inside an existing `<SignalRail>`.
 */
export default function SiteFooter({
  embedded = false,
  defaultOpen = false,
}: {
  embedded?: boolean;
  defaultOpen?: boolean;
} = {}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const footerRef = useRef<HTMLElement>(null);
  const scrollRafRef = useRef<number>(0);
  const [click] = useClickSound();

  // Glide the viewport down frame-by-frame in lockstep with the 220ms accordion
  // expansion so the opened 2x4 grid lands 100% in view without manual scrolling.
  const followOpenIntoView = useCallback(() => {
    cancelAnimationFrame(scrollRafRef.current);
    const start = performance.now();
    const durationMs = 280;

    const abort = () => cancelAnimationFrame(scrollRafRef.current);
    window.addEventListener("wheel", abort, { passive: true, once: true });
    window.addEventListener("touchmove", abort, { passive: true, once: true });

    const step = (now: number) => {
      const el = footerRef.current;
      if (el) {
        const bottomInset = window.innerWidth < 640 ? 69 : 0;
        const overflow =
          el.getBoundingClientRect().bottom - (window.innerHeight - bottomInset);
        if (overflow > 0.5) {
          window.scrollBy(0, overflow);
        }
      }
      if (now - start < durationMs) {
        scrollRafRef.current = requestAnimationFrame(step);
      } else {
        window.removeEventListener("wheel", abort);
        window.removeEventListener("touchmove", abort);
      }
    };

    scrollRafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    return () => cancelAnimationFrame(scrollRafRef.current);
  }, []);

  // Automatically expand if a visitor navigates to `#contact`
  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === "#contact") {
        setOpen(true);
        followOpenIntoView();
      }
    };
    const timer = window.setTimeout(syncFromHash, 0);
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, [followOpenIntoView]);

  const inner = (
    <footer
      ref={footerRef}
      id="contact"
      className="relative w-full pt-3 pb-4 font-mono text-xs sm:pb-5"
    >
      <SignalDivider bleed={false} className="!mb-0" />

      {/* Stationary Full-Width Header Bar (aligned to main's px-4 sm:px-7 grid) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7">
        <div className="flex min-w-0 items-center gap-2">
          <RNMark variant="small" className="size-4 shrink-0" />
          <span className="heading-serif shrink-0 text-[15px] text-foreground">
            Rajkumar Neupane
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Tooltip label="GitHub · raiz-toff" side="top" align="center">
            <a
              href={links.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-[#A9520F] dark:hover:text-[#E8843A]"
            >
              <GitHubIcon className="size-3.5" />
            </a>
          </Tooltip>

          <Tooltip label="LinkedIn · rjneupane" side="top" align="center">
            <a
              href={links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-[#2B5799] dark:hover:text-[#6E97D8]"
            >
              <LinkedInIcon className="size-3.5" />
            </a>
          </Tooltip>

          <Tooltip label="X · Raiztoff" side="top" align="center">
            <a
              href={links.x}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X (Twitter)"
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-[#2E7D46] dark:hover:text-[#4FA36A]"
            >
              <XBrandIcon className="size-3.5" />
            </a>
          </Tooltip>

          <span className="mx-1 h-3.5 w-px bg-border" aria-hidden />

          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              click();
              setOpen((prev) => {
                const next = !prev;
                if (next) followOpenIntoView();
                return next;
              });
            }}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 font-mono text-xs text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{open ? "close" : "details"}</span>
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>

      {/* Collapsible 2×4 Compact Hairline Box Grid */}
      <div
        id={panelId}
        inert={!open ? true : undefined}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-220 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <SignalDivider bleed={false} className="!mb-0" />

          {/* Row 1 */}
          <div className="grid grid-cols-2 border-b border-border/75 sm:grid-cols-4">
            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>location</span>
              <a
                href={identity.locationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={CELL_LINK}
              >
                Toronto, ON
              </a>
            </div>

            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>certified</span>
              <a
                href={links.credly}
                target="_blank"
                rel="noopener noreferrer"
                className={CELL_LINK}
              >
                CCNA · CCST
              </a>
            </div>

            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>email</span>
              <div className="text-foreground">
                <ProtectedEmail label="show address" />
              </div>
            </div>

            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>resume</span>
              <ResumeDownloadButton
                className={cn(CELL_LINK, "cursor-pointer text-left")}
              >
                download pdf ↓
              </ResumeDownloadButton>
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-2 sm:grid-cols-4">
            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>pages</span>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <Link href="/about" className={CELL_LINK}>
                  /about
                </Link>
                <Link href="/roadmap" className={CELL_LINK}>
                  /roadmap
                </Link>
                <Link href="/contact" className={CELL_LINK}>
                  /contact
                </Link>
              </div>
            </div>

            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>source</span>
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={CELL_LINK}
              >
                GitHub
              </a>
            </div>

            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>feeds &amp; agents</span>
              <div className="flex items-center gap-2.5">
                <Link href="/rss.xml" className={CELL_LINK}>
                  rss.xml
                </Link>
                <Link href="/llms.txt" className={CELL_LINK}>
                  llms.txt
                </Link>
              </div>
            </div>

            <div className={FOUR_COL_CELL}>
              <span className={CELL_LABEL}>copyright</span>
              <span className="text-foreground">
                © 2026{" "}
                <span className="heading-serif text-[13.5px]">
                  Rajkumar Neupane
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <SignalDivider bleed={false} className="!mb-0" />
    </footer>
  );

  if (embedded) return inner;

  return (
    <div className="mx-auto w-full max-w-screen px-2">
      <div className="signal-guard-rail mx-auto w-full max-w-3xl">{inner}</div>
    </div>
  );
}
