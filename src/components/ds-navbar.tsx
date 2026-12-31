"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  EthernetPort,
  FolderGit2,
  Images,
  ListTree,
  Mail,
  PenLine,
  type LucideIcon,
} from "lucide-react";
import CommandMenu, { type CommandDocItem } from "./command-menu";
import ThemeToggle from "./theme-toggle";

// Lucide icons at the design system's 1.5px stroke. Labs is an RJ45 port (network labs, not
// a laboratory), Projects a Git folder, Blog a pen on a line, Gallery stacked frames, Contact
// an envelope leading to /contact.
const ICON = { strokeWidth: 1.5, "aria-hidden": true } as const;

const ITEMS: {
  href: string;
  label: string;
  icon: LucideIcon;
  collapseDocsSidebar?: boolean;
  match: (p: string) => boolean;
}[] = [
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
 * The site's navbar (design system): one top bar on every page with
 * four plain links, search and theme; on phones the links move to a bottom tab bar.
 * No dropdowns and nothing that needs hover, and every target is at least 44px.
 * Styled under `html[data-ds]`, which the root layout always sets; see globals.css "Step 5a".
 *
 * @returns The top bar and the phone tab bar.
 */
export default function DsNavbar({
  searchDocs = [],
}: {
  searchDocs?: CommandDocItem[];
} = {}) {
  const pathname = usePathname() ?? "/";
  return (
    <>
      <header className="ds-nav ds-top" aria-label="Site" onClickCapture={blurAfterPointerClick}>
        <div className="ds-top-inner">
          <Link href="/" aria-label="Home" className="ds-home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" width={44} height={30} />
          </Link>
          <nav aria-label="Main" className="ds-links">
            {ITEMS.map(({ href, label, collapseDocsSidebar, match }) => (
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
            <ThemeToggle />
          </div>
        </div>
      </header>
      <nav className="ds-nav ds-tabs" aria-label="Main" onClickCapture={blurAfterPointerClick}>
        {ITEMS.map(({ href, label, icon: Icon, collapseDocsSidebar, match }) => (
          <Link
            key={href}
            href={href}
            className="ds-tab"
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
            <Icon className="ds-tab-icon" {...ICON} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
