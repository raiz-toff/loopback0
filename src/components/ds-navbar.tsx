"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  EthernetPort,
  FolderGit2,
  House,
  Images,
  ListTree,
  Mail,
  PenLine,
  type LucideIcon,
} from "lucide-react";
import { useBottomNavState } from "@/components/bottom-nav/context";
import { haptic } from "@/lib/haptic";
import CommandMenu, { type CommandDocItem } from "./command-menu";
import RNMark from "./rn-mark";
import ThemeToggle from "./theme-toggle";

// Lucide icons at the design system's 1.5px stroke. Home is a clean outline house on mobile tabs
// (while the top-left header carries the T568A RN mark), Labs is an RJ45 port, Projects a Git
// folder, Blog a pen on a line, Gallery stacked frames, and Contact an envelope to /contact.
const ICON = { strokeWidth: 1.5, "aria-hidden": true } as const;

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  collapseDocsSidebar?: boolean;
  match: (p: string) => boolean;
};

const HOME_ITEM: NavItem = {
  href: "/",
  label: "Home",
  icon: House,
  match: (p) => p === "/",
};

const SECTION_ITEMS: NavItem[] = [
  {
    href: "/docs/labs",
    label: "Labs",
    icon: EthernetPort,
    collapseDocsSidebar: true,
    match: (p) =>
      p === "/docs" || p.startsWith("/docs/labs") || p.startsWith("/docs/ccna-labs"),
  },
  {
    href: "/docs/projects",
    label: "Projects",
    icon: FolderGit2,
    collapseDocsSidebar: true,
    match: (p) => p.startsWith("/docs/projects"),
  },
  {
    href: "/blog",
    label: "Blog",
    icon: PenLine,
    match: (p) => p.startsWith("/blog"),
  },
  {
    href: "/gallery",
    label: "Gallery",
    icon: Images,
    match: (p) => p.startsWith("/gallery"),
  },
  {
    href: "/contact",
    label: "Contact",
    icon: Mail,
    match: (p) => p.startsWith("/contact"),
  },
];

const MOBILE_ITEMS: NavItem[] = [HOME_ITEM, ...SECTION_ITEMS];

/**
 * Drops focus from a bar control after a pointer click. A clicked button keeps focus, and the
 * next key press (the D shortcut is a single key) makes the browser treat that focus as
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
 * The site's unified navbar (design system):
 * - Top bar on every page: RN home mark, five section links (>= 640px), search, docs tree
 *   toggle (when in mobile/compact Flux docs layout), and theme switch.
 * - Bottom tab bar on phones (< 640px) across EVERY route including Home: six compact Mira
 *   tabs (Home, Labs, Projects, Blog, Gallery, Contact) with >= 44px touch targets, subtle
 *   bg-muted active highlight, and tap-active-to-scroll-top.
 *
 * @returns The sticky top bar and the unified phone bottom tab bar.
 */
export default function DsNavbar({
  searchDocs = [],
}: {
  searchDocs?: CommandDocItem[];
} = {}) {
  const pathname = usePathname() ?? "/";
  const { hidden } = useBottomNavState();

  return (
    <>
      <header className="ds-nav ds-top" aria-label="Site" onClickCapture={blurAfterPointerClick}>
        <div className="ds-top-inner">
          <span
            aria-hidden
            className="pointer-events-none absolute top-[53.5px] left-0 z-[61] size-[5px] border border-foreground/25 bg-background"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-[53.5px] right-0 z-[61] size-[5px] border border-foreground/25 bg-background"
          />
          <Link
            href="/"
            aria-label="Home"
            aria-current={pathname === "/" ? "page" : undefined}
            className="ds-home"
          >
            <RNMark className="h-[30px] w-auto" />
          </Link>
          <nav aria-label="Main" className="ds-links">
            {SECTION_ITEMS.map(({ href, label, collapseDocsSidebar, match }) => (
              <Link
                key={href}
                href={href}
                className="ds-link"
                aria-current={match(pathname) ? "page" : undefined}
                onClick={
                  collapseDocsSidebar
                    ? () =>
                        window.dispatchEvent(
                          new Event("ds:collapse-docs-sidebar"),
                        )
                    : undefined
                }
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="ds-tools">
            <CommandMenu docs={searchDocs} enableHotkeys />
            {/* Mobile & compact Flux docs layout (< 768px): opens the docs page tree drawer. */}
            <button
              type="button"
              className="ds-pages"
              aria-label="Open page list"
              onClick={() =>
                document
                  .querySelector<HTMLButtonElement>(
                    'button[aria-controls="nd-sidebar"]',
                  )
                  ?.click()
              }
            >
              <ListTree size={20} {...ICON} />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <nav
        className="ds-nav ds-tabs"
        aria-label="Main"
        data-hidden={hidden ? "true" : undefined}
        inert={hidden || undefined}
        onClickCapture={blurAfterPointerClick}
      >
        {MOBILE_ITEMS.map(({ href, label, icon: Icon, collapseDocsSidebar, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              className="ds-tab"
              aria-current={active ? "page" : undefined}
              onClick={(e) => {
                haptic(10);
                if (collapseDocsSidebar) {
                  window.dispatchEvent(new Event("ds:collapse-docs-sidebar"));
                }
                if (pathname === href && window.scrollY > 24) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            >
              <Icon className="ds-tab-icon" {...ICON} />
              <span className="ds-tab-label">{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
