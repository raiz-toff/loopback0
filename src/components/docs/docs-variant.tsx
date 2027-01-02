"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type * as PageTree from "fumadocs-core/page-tree";
import { useSidebar } from "@fumadocs/base-ui/components/sidebar/base";
import type { BaseLayoutProps, LayoutTab } from "@fumadocs/base-ui/layouts/shared";
import { DocsLayout as SpaciousLayout } from "@fumadocs/base-ui/layouts/spacious";
import {
  Sidebar as SpaciousSidebar,
  SidebarDrawer as SpaciousSidebarDrawer,
  SidebarProvider as SpaciousSidebarProvider,
} from "@fumadocs/base-ui/layouts/spacious/slots/sidebar";
import { DocsLayout as FluxLayout } from "@fumadocs/base-ui/layouts/flux";
import * as SpaciousPage from "@fumadocs/base-ui/layouts/spacious/page";
import * as FluxPage from "@fumadocs/base-ui/layouts/flux/page";
import { Dialog } from "@base-ui/react/dialog";
import type { DocsVariant } from "@/lib/docs-variant";
import { DocsAskAiPanel, OPEN_ASK_AI_EVENT } from "./ask-ai-panel";
import { NavPill } from "./nav-pill";

// Spacious above the md breakpoint, Flux below it, decided by the viewport and
// re-evaluated on resize. The server passes its user-agent guess as `initial`
// so the first paint is right on phones; after hydration the media query wins.
// Layout and page parts both read the same context, because each fumadocs
// layout family requires its own page components.

const PHONE_QUERY = "(max-width: 767.98px)";
const OVERVIEW_ROOTS = new Set(["/docs", "/docs/labs", "/docs/projects"]);

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const VariantContext = createContext<DocsVariant>("spacious");

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function DocsVariantProvider({ initial, children }: { initial: DocsVariant; children: ReactNode }) {
  const variant = useSyncExternalStore<DocsVariant>(
    subscribe,
    () => (window.matchMedia(PHONE_QUERY).matches ? "flux" : "spacious"),
    () => initial
  );
  return <VariantContext.Provider value={variant}>{children}</VariantContext.Provider>;
}

export function useDocsVariant(): DocsVariant {
  return useContext(VariantContext);
}

/**
 * Keeps the desktop Spacious sidebar closed by default when opening Labs or
 * Projects from the top bar (and on `/docs/labs` & `/docs/projects` overview
 * landing pages), while still letting the reader toggle it open via the top-left
 * sidebar button or `Ctrl+B` / `⌘B`.
 */
function SidebarCollapseSync({ onReady }: { onReady: () => void }) {
  const { setCollapsed } = useSidebar();
  const pathname = usePathname() ?? "";
  const initialized = useRef(false);

  useIsomorphicLayoutEffect(() => {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    if (!initialized.current) {
      initialized.current = true;
      if (OVERVIEW_ROOTS.has(cleanPath)) {
        setCollapsed(true);
      }
      onReady();
      return;
    }

    if (OVERVIEW_ROOTS.has(cleanPath)) {
      setCollapsed(true);
    }
  }, [onReady, pathname, setCollapsed]);

  useEffect(() => {
    const onTopNavCollapse = () => setCollapsed(true);
    window.addEventListener("ds:collapse-docs-sidebar", onTopNavCollapse);
    return () =>
      window.removeEventListener("ds:collapse-docs-sidebar", onTopNavCollapse);
  }, [setCollapsed]);

  return null;
}

function CollapsedDefaultSidebarProvider(
  props: ComponentProps<typeof SpaciousSidebarProvider>,
) {
  const pathname = usePathname() ?? "";
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const startsCollapsed = OVERVIEW_ROOTS.has(cleanPath);
  const [ready, setReady] = useState(!startsCollapsed);

  return (
    <div
      className="contents"
      data-docs-sidebar-init={ready ? "ready" : "collapsed"}
    >
      <SpaciousSidebarProvider {...props}>
        <SidebarCollapseSync onReady={() => setReady(true)} />
        {props.children}
      </SpaciousSidebarProvider>
    </div>
  );
}

const SPACIOUS_SIDEBAR_SLOTS = {
  provider: CollapsedDefaultSidebarProvider,
  main: SpaciousSidebar,
  drawer: SpaciousSidebarDrawer,
};

type SwitchProps = BaseLayoutProps & { tree: PageTree.Root; tabs?: LayoutTab[]; children: ReactNode };

/** Renders the Spacious or Flux DocsLayout for the current variant. */
export function DocsLayoutSwitch({ nav, ...props }: SwitchProps) {
  const variant = useDocsVariant();
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    const onOpenAi = () => setAiOpen((prev) => !prev);
    window.addEventListener(OPEN_ASK_AI_EVENT, onOpenAi);
    return () => window.removeEventListener(OPEN_ASK_AI_EVENT, onOpenAi);
  }, []);

  if (variant === "flux") {
    return (
      <>
        <FluxLayout {...props} nav={{ ...nav, title: NavPill }} />
        <Dialog.Root open={aiOpen} onOpenChange={setAiOpen}>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-80 bg-black/35 transition-opacity duration-150 dark:bg-black/55 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
            <Dialog.Popup className="fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom,0px))] z-90 flex max-h-[82dvh] flex-col overflow-hidden rounded-lg border border-border bg-background shadow-lg outline-none">
              <Dialog.Title className="sr-only">Ask AI</Dialog.Title>
              <DocsAskAiPanel onClose={() => setAiOpen(false)} />
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </>
    );
  }
  return (
    <SpaciousLayout
      {...props}
      nav={{ ...nav, title: NavPill }}
      slots={{ sidebar: SPACIOUS_SIDEBAR_SLOTS }}
      aiChat={{
        open: aiOpen,
        onOpenChange: setAiOpen,
        panel: <DocsAskAiPanel onClose={() => setAiOpen(false)} />,
      }}
    />
  );
}

// Page parts, each resolved against the active family.
function pick<K extends keyof typeof SpaciousPage & keyof typeof FluxPage>(variant: DocsVariant, name: K) {
  return (variant === "flux" ? FluxPage : SpaciousPage)[name];
}

export function DocsPage(props: ComponentProps<typeof SpaciousPage.DocsPage>) {
  const C = pick(useDocsVariant(), "DocsPage") as typeof SpaciousPage.DocsPage;
  return <C {...props} />;
}
export function DocsTitle(props: ComponentProps<typeof SpaciousPage.DocsTitle>) {
  const C = pick(useDocsVariant(), "DocsTitle") as typeof SpaciousPage.DocsTitle;
  return <C {...props} />;
}
export function DocsDescription(props: ComponentProps<typeof SpaciousPage.DocsDescription>) {
  const C = pick(useDocsVariant(), "DocsDescription") as typeof SpaciousPage.DocsDescription;
  return <C {...props} />;
}
export function DocsBody(props: ComponentProps<typeof SpaciousPage.DocsBody>) {
  const C = pick(useDocsVariant(), "DocsBody") as typeof SpaciousPage.DocsBody;
  return <C {...props} />;
}
export function EditOnGitHub(props: ComponentProps<typeof SpaciousPage.EditOnGitHub>) {
  const C = pick(useDocsVariant(), "EditOnGitHub") as typeof SpaciousPage.EditOnGitHub;
  return <C {...props} />;
}
export function MarkdownCopyButton(props: ComponentProps<typeof SpaciousPage.MarkdownCopyButton>) {
  const C = pick(useDocsVariant(), "MarkdownCopyButton") as typeof SpaciousPage.MarkdownCopyButton;
  return <C {...props} />;
}
export function ViewOptionsPopover(props: ComponentProps<typeof SpaciousPage.ViewOptionsPopover>) {
  const C = pick(useDocsVariant(), "ViewOptionsPopover") as typeof SpaciousPage.ViewOptionsPopover;
  return <C {...props} />;
}
