"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/cn";
import Tooltip from "./tooltip";
import { useClickSound } from "@/hooks/use-click-sound";

/** Cookie that `src/proxy.ts` reads to serve the full home page at `/`. */
export const HOME_VIEW_COOKIE = "home-view";
export type HomeView = "zen" | "full";

const HINT: Record<HomeView, string> = {
  zen: "Zen view: the short version. Switch to full",
  full: "Full view: everything. Switch to zen",
};

/**
 * Stores the chosen view for a year.
 *
 * @param view - The view to remember.
 */
function rememberView(view: HomeView) {
  document.cookie = `${HOME_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

/** Zen: three short lines, the one-line-per-item list. */
function ZenIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden {...props}>
      <path d="M3 4.5h10M3 8h7M3 11.5h8.5" />
    </svg>
  );
}

/** Full: a grid of blocks, the detailed page. */
function FullIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden {...props}>
      <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
      <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
      <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
      <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
    </svg>
  );
}

/**
 * Square header button, styled like the theme toggle, that flips the home
 * page between the zen (default) and full view. The icon shows the current
 * view: lines for zen, blocks for full.
 *
 * Side effects: plays the click sound, writes the `home-view` cookie for a
 * year, then re-renders `/` so the proxy serves the other view (or navigates
 * to `/` from `/full`).
 *
 * @param current - The view the page renders.
 * @returns The button.
 */
export function HomeViewSwitch({ current }: { current: HomeView }) {
  const router = useRouter();
  const pathname = usePathname();
  const [click] = useClickSound();
  const [pending, startTransition] = useTransition();
  const next: HomeView = current === "zen" ? "full" : "zen";
  const Icon = current === "zen" ? ZenIcon : FullIcon;

  const flip = () => {
    click();
    rememberView(next);
    startTransition(() => {
      if (pathname === "/") router.refresh();
      else router.push("/");
    });
  };

  return (
    <Tooltip label={HINT[current]} side="bottom">
      <button
        type="button"
        onClick={flip}
        aria-label={`Home page view: ${current}. Switch to ${next}`}
        className={cn(
          "relative flex size-8 items-center justify-center rounded-md border bg-background text-foreground/80 shadow-2xs transition-[background-color,scale,opacity] duration-150 ease-out after:absolute after:-inset-1.5 after:content-[''] hover:bg-muted active:scale-[0.96] cursor-pointer",
          pending && "opacity-60",
        )}
      >
        <Icon className="size-4" />
      </button>
    </Tooltip>
  );
}
