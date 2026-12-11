"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { EthernetPort, FileDown, FolderGit2, ListTree, Map, PenLine, type LucideIcon } from "lucide-react";
import CommandMenu from "./command-menu";
import ThemeToggle from "./theme-toggle";
import { HOME_VIEW_COOKIE, HomeViewSwitch, type HomeView } from "./home-view-switch";

// Lucide icons at the design system's 1.5px stroke. Labs is an RJ45 port (network labs, not
// a laboratory), Projects a Git folder, Blog a pen on a line, Resume a document with a down arrow
// (it downloads the PDF).
const ICON = { strokeWidth: 1.5, "aria-hidden": true } as const;

const ITEMS: { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean }[] = [
  { href: "/docs/labs", label: "Labs", icon: EthernetPort, match: (p) => p === "/docs" || p.startsWith("/docs/labs") || p.startsWith("/docs/ccna-labs") },
  { href: "/docs/projects", label: "Projects", icon: FolderGit2, match: (p) => p.startsWith("/docs/projects") },
  { href: "/roadmap", label: "Roadmap", icon: Map, match: (p) => p.startsWith("/roadmap") },
  { href: "/blog", label: "Blog", icon: PenLine, match: (p) => p.startsWith("/blog") },
  // Downloads the PDF (components/resume-links.tsx), so it is never the current page.
  { href: "/resume", label: "Resume", icon: FileDown, match: () => false },
];

const noSubscribe = () => () => {};

/**
 * Drops focus from a bar control after a pointer click. A clicked button keeps focus, and the
 * next key press (the D and Z shortcuts are single keys) makes the browser treat that focus as
 * keyboard focus: the ring and the tooltip light up on a button nobody is using. Keyboard
 * activation (Enter, Space) reports `detail` 0 and keeps its focus.
 *
 * @param e - The click, captured on the bar.
 */
function blurAfterPointerClick(e: React.MouseEvent) {
  if (e.detail === 0) return;
  const control = (e.target as HTMLElement).closest<HTMLElement>("a, button");
  if (!control) return;
  requestAnimationFrame(() => {
    if (document.activeElement === control) control.blur();
  });
}

/**
 * The home view the visitor sees, from the path (`/full`) or the `home-view` cookie that
 * `src/proxy.ts` reads to serve the full view at `/`. Null on the server and on other pages,
 * so the switch renders only after hydration and only on the home page.
 *
 * @param pathname - The current path.
 * @returns The current home view, or null when the page is not the home page.
 */
function useHomeView(pathname: string): HomeView | null {
  const cookie = useSyncExternalStore(
    noSubscribe,
    () => document.cookie.match(new RegExp(`(?:^|; )${HOME_VIEW_COOKIE}=([^;]*)`))?.[1] ?? "",
    () => null,
  );
  if (pathname === "/full") return "full";
  if (pathname !== "/" || cookie === null) return null;
  return cookie === "full" ? "full" : "zen";
}

/**
 * The site's navbar (design system): one top bar on every page with
 * four plain links, search and theme (plus the zen/full switch on the home page); on phones the links move to a bottom tab bar.
 * No dropdowns and nothing that needs hover, and every target is at least 44px.
 * Styled under `html[data-ds]`, which the root layout always sets; see globals.css "Step 5a".
 *
 * @returns The top bar and the phone tab bar.
 */
export default function DsNavbar() {
  const pathname = usePathname() ?? "/";
  const homeView = useHomeView(pathname);
  return (
    <>
      <header className="ds-nav ds-top" aria-label="Site" onClickCapture={blurAfterPointerClick}>
        <div className="ds-top-inner">
          <Link href="/" aria-label="Home" className="ds-home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" width={44} height={30} />
          </Link>
          <nav aria-label="Main" className="ds-links">
            {ITEMS.map(({ href, label, icon: Icon, match }) => (
              <Link key={href} href={href} className="ds-link" aria-current={match(pathname) ? "page" : undefined}>
                <Icon className="ds-link-icon" {...ICON} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="ds-tools">
            <CommandMenu />
            {/* Phones, docs pages only (CSS shows it while the docs sidebar exists): opens the
                docs page list through fumadocs' own toggle, whose bottom row is hidden. */}
            <button
              type="button"
              className="ds-pages"
              aria-label="Open page list"
              onClick={() => document.querySelector<HTMLButtonElement>('button[aria-controls="nd-sidebar"]')?.click()}
            >
              <ListTree size={20} {...ICON} />
            </button>
            {homeView && <HomeViewSwitch current={homeView} />}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <nav className="ds-nav ds-tabs" aria-label="Main" onClickCapture={blurAfterPointerClick}>
        {ITEMS.map(({ href, label, icon: Icon, match }) => (
          <Link key={href} href={href} className="ds-tab" aria-current={match(pathname) ? "page" : undefined}>
            <Icon className="ds-tab-icon" {...ICON} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
