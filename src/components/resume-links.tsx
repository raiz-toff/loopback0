"use client";

import { useEffect } from "react";
import { downloadResume } from "@/lib/resume-download";
import { haptic } from "@/lib/haptic";

/**
 * Turns every link to `/resume` into a download: the site has no resume page (the portfolio is
 * the resume), so a click fetches the PDF from `POST /api/resume` instead of navigating. One
 * listener covers every nav (top bar, phone tabs, docs header, menus, home links). Modified
 * clicks (new tab, middle click) and no-JS visits follow the link, and `/resume` redirects to
 * the home page (next.config.ts).
 *
 * Side effects: while the PDF loads, the clicked link gets `data-resume-state="loading"`; on a
 * failure it gets `"error"` for a few seconds (styled in globals.css).
 *
 * @returns Nothing; it only installs the listener.
 */
export function ResumeLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname !== "/resume") return;
      // Capture phase on window: runs before Next's <Link> handler, which never sees the click.
      e.preventDefault();
      e.stopPropagation();
      if (link.dataset.resumeState === "loading") return;
      haptic();
      link.dataset.resumeState = "loading";
      link.setAttribute("aria-busy", "true");
      downloadResume()
        .then(() => delete link.dataset.resumeState)
        .catch(() => {
          link.dataset.resumeState = "error";
          setTimeout(() => delete link.dataset.resumeState, 3000);
        })
        .finally(() => link.removeAttribute("aria-busy"));
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
