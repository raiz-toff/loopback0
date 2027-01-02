"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { useSearchContext } from "@fumadocs/base-ui/contexts/search";
import type { SortedResult } from "fumadocs-core/search";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import {
  BookOpen,
  Copy,
  EthernetPort,
  FileDown,
  FileText,
  FolderGit2,
  Hash,
  Images,
  Loader2,
  Mail,
  MessageSquareCode,
  Monitor,
  Moon,
  PenLine,
  Route,
  Rss,
  SunMedium,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { OPEN_ASK_AI_EVENT } from "@/components/docs/ask-ai-panel";
import RNMark from "@/components/rn-mark";
import {
  CornerDownLeftIcon,
  GitHubIcon,
  LinkedInIcon,
  SearchIcon,
  VerifiedIcon,
  XBrandIcon,
} from "@/components/icons";
import { links, projects } from "@/data/profile";
import { cn } from "@/lib/cn";
import { getContactEmail } from "@/lib/contact";
import { haptic } from "@/lib/haptic";
import { downloadResume } from "@/lib/resume-download";
import {
  isSoundEnabled,
  playClickSound,
  playCopySuccessSound,
  playRj45LatchSound,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from "@/lib/soundcn/sound-engine";

export type CommandDocItem = {
  title: string;
  href: string;
  category: "project" | "lab" | "blog";
  hint?: string;
};

type CommandKind =
  | "page"
  | "project"
  | "lab"
  | "post"
  | "section"
  | "link"
  | "command";

type CommandEntry = {
  id: string;
  group: string;
  title: string;
  snippet?: string;
  indent?: "heading" | "text";
  kind: CommandKind;
  icon: React.ReactNode;
  hint?: string;
  shortcut?: string;
  keywords?: string[];
  action: () => void;
};

const ENTER_ACTION_LABELS: Record<CommandKind, string> = {
  page: "Go to page",
  project: "Go to project",
  lab: "Go to lab",
  post: "Read post",
  section: "Jump to section",
  link: "Open link",
  command: "Run command",
};

const fullTextSearchCache = new Map<string, SortedResult[]>();

function cleanSearchSnippet(raw: string): string {
  return raw
    .replace(/```[\w-]*\n?/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/gm, " ")
    .replace(/\|/g, " · ")
    .replace(/[`*_~>#]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightMatches(text: string, rawQuery: string): React.ReactNode {
  const terms = Array.from(
    new Set(
      rawQuery
        .trim()
        .split(/\s+/)
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);
  if (terms.length === 0 || !text) return text;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);
  if (parts.length <= 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="bg-transparent font-medium text-link underline decoration-link/45 underline-offset-2"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

const CHORD_ROUTES: Record<string, string> = {
  h: "/",
  l: "/docs/labs",
  p: "/docs/projects",
  b: "/blog",
  s: "/about",
  g: "/gallery",
  c: "/contact",
  r: "/roadmap",
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * Inset 1px keycap adapted from ncdai/chanhdai.com `ds/ui/kbd.tsx` (MIT).
 */
export function Kbd({
  className,
  children,
  ...props
}: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-xs px-1 font-sans text-xs/none font-normal tracking-tight text-muted-foreground select-none [&_svg:not([class*='size-'])]:size-3",
        "bg-black/5 shadow-[inset_0_0_1px] shadow-black/12 dark:bg-white/10 dark:shadow-white/20",
        className
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}

export function KbdGroup({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="kbd-group"
      className={cn("inline-flex items-center gap-0.75", className)}
      {...props}
    />
  );
}

function subscribeNoop() {
  return () => {};
}

function getIsMacSnapshot(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

export default function CommandMenu({
  docs = [],
  enableHotkeys = false,
  triggerClassName,
}: {
  docs?: CommandDocItem[];
  enableHotkeys?: boolean;
  triggerClassName?: string;
} = {}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const isDocsRoute = pathname === "/docs" || pathname.startsWith("/docs/");
  const {
    open: externalSearchOpen,
    setOpenSearch,
    dialogHandle,
  } = useSearchContext();
  const { setTheme } = useTheme();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [remoteState, setRemoteState] = useState<{
    query: string;
    results: SortedResult[];
  } | null>(null);

  const dialogOpen = isOpen || externalSearchOpen;
  const trimmedQuery = query.trim();
  const cachedRemote = trimmedQuery
    ? fullTextSearchCache.get(trimmedQuery)
    : undefined;
  const remoteResults = useMemo(
    () =>
      !trimmedQuery
        ? []
        : cachedRemote ??
          (remoteState?.query === trimmedQuery ? remoteState.results : []),
    [cachedRemote, remoteState, trimmedQuery]
  );
  const isSearching = Boolean(
    dialogOpen &&
      trimmedQuery &&
      !cachedRemote &&
      remoteState?.query !== trimmedQuery
  );

  const isMac = useSyncExternalStore(
    subscribeNoop,
    getIsMacSnapshot,
    () => false
  );
  const soundEnabled = useSyncExternalStore(
    subscribeSoundPreference,
    isSoundEnabled,
    () => true
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const movedByKeys = useRef(false);
  const lastPointer = useRef({ x: -1, y: -1 });

  const close = useCallback(() => {
    setIsOpen(false);
    setOpenSearch(false);
    setQuery("");
    setCursor(0);
    setRemoteState(null);
  }, [setOpenSearch]);

  const navigateToUrl = useCallback(
    (url: string) => {
      close();
      const hashIdx = url.indexOf("#");
      if (hashIdx !== -1 && typeof window !== "undefined") {
        const targetPath = url.slice(0, hashIdx) || window.location.pathname;
        const targetHash = decodeURIComponent(url.slice(hashIdx + 1));
        if (targetPath === window.location.pathname) {
          window.history.pushState(null, "", url);
          document
            .getElementById(targetHash)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      router.push(url);
    },
    [close, router]
  );

  // Query Fumadocs /api/search full-text index across Labs, Projects, and Blog
  useEffect(() => {
    if (!dialogOpen || !trimmedQuery || fullTextSearchCache.has(trimmedQuery)) {
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const url = new URL("/api/search", window.location.origin);
        url.searchParams.set("query", trimmedQuery);
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error("Search request failed");
        const data = (await res.json()) as SortedResult[];
        fullTextSearchCache.set(trimmedQuery, data);
        if (!controller.signal.aborted) {
          setRemoteState({ query: trimmedQuery, results: data });
        }
      } catch {
        if (!controller.signal.aborted) {
          setRemoteState({ query: trimmedQuery, results: [] });
        }
      }
    }, 75);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [dialogOpen, trimmedQuery]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      void playClickSound({ volume: 0.45 });
      if (nextOpen) {
        lastPointer.current = { x: -1, y: -1 };
        setIsOpen(true);
      } else {
        close();
      }
    },
    [close]
  );

  const applyTheme = useCallback(
    (theme: "light" | "dark" | "system") => {
      void playClickSound({ volume: 0.5 });
      haptic([12, 45, 22]);
      close();
      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const run = () => flushSync(() => setTheme(theme));
      if (reduceMotion || typeof document === "undefined" || !document.startViewTransition) {
        run();
      } else {
        const root = document.documentElement;
        root.dataset.themeSwitching = "";
        const latchTimer = window.setTimeout(() => {
          playRj45LatchSound();
        }, 165);
        const vt = document.startViewTransition(run);
        vt.finished.finally(() => {
          window.clearTimeout(latchTimer);
          delete root.dataset.themeSwitching;
        });
      }
    },
    [close, setTheme]
  );

  const entries = useMemo<CommandEntry[]>(() => {
    const navigate = (href: string) => () => {
      close();
      router.push(href);
    };

    const jumpSection = (hash: string) => () => {
      close();
      const el =
        typeof document !== "undefined" ? document.querySelector(hash) : null;
      if (el) el.scrollIntoView({ behavior: "smooth" });
      else router.push(`/${hash}`);
    };

    const openExternal = (url: string) => () => {
      close();
      window.open(url, "_blank", "noopener,noreferrer");
    };

    const list: CommandEntry[] = [
      // Menu (sentence-case headings per chanhdai.com 2026-12-28 convention)
      {
        id: "menu-home",
        group: "Menu",
        title: "Home",
        kind: "page",
        icon: <RNMark className="h-3.5 w-auto" />,
        shortcut: "GH",
        keywords: ["front", "index", "bio"],
        action: navigate("/"),
      },
      {
        id: "menu-labs",
        group: "Menu",
        title: "Labs",
        kind: "page",
        icon: <EthernetPort strokeWidth={1.75} />,
        shortcut: "GL",
        keywords: ["ccna", "homelab", "guides", "networking"],
        action: navigate(links.labs),
      },
      {
        id: "menu-projects",
        group: "Menu",
        title: "Projects",
        kind: "page",
        icon: <FolderGit2 strokeWidth={1.75} />,
        shortcut: "GP",
        keywords: ["open source", "tools", "apps"],
        action: navigate(links.projects),
      },
      {
        id: "menu-blog",
        group: "Menu",
        title: "Blog",
        kind: "page",
        icon: <PenLine strokeWidth={1.75} />,
        shortcut: "GB",
        keywords: ["writing", "articles", "posts"],
        action: navigate(links.blog),
      },
      {
        id: "menu-story",
        group: "Menu",
        title: "My story",
        kind: "page",
        icon: <User strokeWidth={1.75} />,
        shortcut: "GS",
        keywords: ["about", "kathmandu", "background"],
        action: navigate("/about"),
      },
      {
        id: "menu-gallery",
        group: "Menu",
        title: "Gallery",
        kind: "page",
        icon: <Images strokeWidth={1.75} />,
        shortcut: "GG",
        keywords: ["photos", "photography", "workshop"],
        action: navigate(links.gallery),
      },
      {
        id: "menu-contact",
        group: "Menu",
        title: "Contact",
        kind: "page",
        icon: <Mail strokeWidth={1.75} />,
        shortcut: "GC",
        keywords: ["email", "hire", "message", "postcard", "globe"],
        action: navigate("/contact"),
      },
      {
        id: "menu-roadmap",
        group: "Menu",
        title: "Roadmap",
        kind: "page",
        icon: <Route strokeWidth={1.75} />,
        shortcut: "GR",
        keywords: ["learning", "progress", "goals"],
        action: navigate("/roadmap"),
      },

      // Portfolio sections on /
      {
        id: "sec-about",
        group: "Portfolio",
        title: "About",
        kind: "page",
        icon: <User strokeWidth={1.75} />,
        action: jumpSection("#about"),
      },
      {
        id: "sec-projects",
        group: "Portfolio",
        title: "Recent projects",
        kind: "page",
        icon: <FolderGit2 strokeWidth={1.75} />,
        action: jumpSection("#projects"),
      },
      {
        id: "sec-labs",
        group: "Portfolio",
        title: "Lab notes",
        kind: "page",
        icon: <EthernetPort strokeWidth={1.75} />,
        action: jumpSection("#lab-log"),
      },
      {
        id: "sec-writing",
        group: "Portfolio",
        title: "Writing",
        kind: "page",
        icon: <PenLine strokeWidth={1.75} />,
        action: jumpSection("#blog"),
      },
    ];

    // Projects (from profile.ts + docs)
    const seenProjectHrefs = new Set<string>();
    for (const p of projects) {
      const target = p.page ?? p.docs ?? p.source ?? "#";
      const external = target.startsWith("http");
      seenProjectHrefs.add(target);
      list.push({
        id: `proj-${p.name}`,
        group: "Projects",
        title: p.name,
        kind: external ? "link" : "project",
        icon: <FolderGit2 strokeWidth={1.75} />,
        hint: p.stack,
        keywords: [p.kind, p.stack, p.description],
        action: external ? openExternal(target) : navigate(target),
      });
    }

    for (const d of docs) {
      if (d.category === "project" && !seenProjectHrefs.has(d.href)) {
        list.push({
          id: `doc-proj-${d.href}`,
          group: "Projects",
          title: d.title,
          kind: "project",
          icon: <FolderGit2 strokeWidth={1.75} />,
          hint: d.hint,
          keywords: ["project", d.hint ?? ""],
          action: navigate(d.href),
        });
      }
    }

    // Lab guides
    for (const d of docs) {
      if (d.category === "lab") {
        list.push({
          id: `doc-lab-${d.href}`,
          group: "Lab guides",
          title: d.title,
          kind: "lab",
          icon: <BookOpen strokeWidth={1.75} />,
          hint: d.hint,
          keywords: ["lab", "ccna", "guide", d.hint ?? ""],
          action: navigate(d.href),
        });
      }
    }

    // Blog posts
    for (const d of docs) {
      if (d.category === "blog") {
        list.push({
          id: `doc-blog-${d.href}`,
          group: "Blog",
          title: d.title,
          kind: "post",
          icon: <PenLine strokeWidth={1.75} />,
          hint: d.hint,
          keywords: ["blog", "post", "article", d.hint ?? ""],
          action: navigate(d.href),
        });
      }
    }

    // Social links
    list.push(
      {
        id: "social-github",
        group: "Social links",
        title: "GitHub",
        kind: "link",
        icon: <GitHubIcon className="size-4" />,
        hint: "raiz-toff",
        keywords: ["code", "repos"],
        action: openExternal(links.github),
      },
      {
        id: "social-linkedin",
        group: "Social links",
        title: "LinkedIn",
        kind: "link",
        icon: <LinkedInIcon className="size-4" />,
        hint: "rjneupane",
        keywords: ["work", "career", "connect"],
        action: openExternal(links.linkedin),
      },
      {
        id: "social-x",
        group: "Social links",
        title: "X",
        kind: "link",
        icon: <XBrandIcon className="size-3.5" />,
        hint: "Raiztoff",
        keywords: ["twitter", "social", "x"],
        action: openExternal(links.x),
      },
      {
        id: "social-credly",
        group: "Social links",
        title: "Credly",
        kind: "link",
        icon: <VerifiedIcon className="size-4" />,
        hint: "verify badges",
        keywords: ["ccna", "ccst", "certifications"],
        action: openExternal(links.credly),
      }
    );

    // Theme
    list.push(
      {
        id: "theme-light",
        group: "Theme",
        title: "Light",
        kind: "command",
        icon: <SunMedium strokeWidth={1.75} />,
        keywords: ["theme", "appearance", "day", "light mode"],
        action: () => applyTheme("light"),
      },
      {
        id: "theme-dark",
        group: "Theme",
        title: "Dark",
        kind: "command",
        icon: <Moon strokeWidth={1.75} />,
        keywords: ["theme", "appearance", "night", "dark mode"],
        action: () => applyTheme("dark"),
      },
      {
        id: "theme-system",
        group: "Theme",
        title: "System",
        kind: "command",
        icon: <Monitor strokeWidth={1.75} />,
        keywords: ["theme", "appearance", "auto", "os"],
        action: () => applyTheme("system"),
      }
    );

    // Sound preference
    list.push({
      id: "cmd-sound",
      group: "Sound",
      title: soundEnabled ? "Turn off sound" : "Turn on sound",
      kind: "command",
      icon: soundEnabled ? (
        <VolumeX strokeWidth={1.75} />
      ) : (
        <Volume2 strokeWidth={1.75} />
      ),
      keywords: ["mute", "unmute", "audio", "volume", "sound"],
      action: () => {
        const next = toggleSoundEnabled();
        if (next) void playClickSound({ volume: 0.5 });
        haptic(20);
        setFeedback(next ? "Sound turned on" : "Sound turned off");
        window.setTimeout(() => setFeedback(null), 1600);
      },
    });

    // Other commands & resources
    if (isDocsRoute) {
      list.push({
        id: "docs-ask-ai",
        group: "Other",
        title: "Ask AI about this page",
        kind: "command",
        icon: <MessageSquareCode strokeWidth={1.75} />,
        hint: "Markdown + topology",
        keywords: ["ai", "ask", "gemini", "chatgpt", "claude", "explain", "llm"],
        action: () => {
          close();
          window.dispatchEvent(new Event(OPEN_ASK_AI_EVENT));
        },
      });
    }

    list.push(
      {
        id: "other-resume",
        group: "Other",
        title: "Download resume",
        kind: "command",
        icon: <FileDown strokeWidth={1.75} />,
        hint: "PDF",
        keywords: ["cv", "pdf", "hire"],
        action: () => {
          close();
          downloadResume().catch(() => router.push(links.resume));
        },
      },
      {
        id: "other-copy-email",
        group: "Other",
        title: "Copy email address",
        kind: "command",
        icon: <Copy strokeWidth={1.75} />,
        keywords: ["contact", "mail", "email", "hire"],
        action: () => {
          getContactEmail()
            .then(async (addr) => {
              void playCopySuccessSound();
              haptic();
              await navigator.clipboard.writeText(addr);
              setFeedback("Email copied");
              window.setTimeout(() => {
                setFeedback(null);
                close();
              }, 850);
            })
            .catch(() => {
              close();
              router.push("/contact");
            });
        },
      },
      {
        id: "other-send-email",
        group: "Other",
        title: "Send email",
        kind: "command",
        icon: <Mail strokeWidth={1.75} />,
        hint: "mail app",
        keywords: ["contact", "mailto"],
        action: () => {
          close();
          getContactEmail()
            .then((addr) => {
              window.location.href = `mailto:${addr}`;
            })
            .catch(() => router.push("/contact"));
        },
      },
      {
        id: "other-rss",
        group: "Other",
        title: "RSS feed",
        kind: "link",
        icon: <Rss strokeWidth={1.75} />,
        hint: "/rss.xml",
        keywords: ["feed", "atom", "subscribe"],
        action: openExternal("/rss.xml"),
      }
    );

    return list;
  }, [applyTheme, close, docs, isDocsRoute, router, soundEnabled]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    const terms = q.split(/\s+/);

    const localMatches = entries.filter((item) => {
      const hay = [
        item.title,
        item.group,
        item.hint ?? "",
        ...(item.keywords ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => hay.includes(t));
    });

    const fullTextEntries: CommandEntry[] = [];
    const seenFullTextPages = new Set<string>();
    let currentPageTitle = "";

    for (const r of remoteResults) {
      const clean = cleanSearchSnippet(String(r.content ?? ""));
      if (!clean) continue;
      const baseUrl = r.url.split("#")[0] ?? r.url;

      if (r.type === "page") {
        seenFullTextPages.add(baseUrl);
        currentPageTitle = clean;
        const isProj = baseUrl.startsWith("/docs/projects");
        const isCcna = baseUrl.startsWith("/docs/ccna-labs");
        const isLab = isCcna || baseUrl.startsWith("/docs/labs");
        const isBlog = baseUrl.startsWith("/blog");

        fullTextEntries.push({
          id: `ft-page-${r.id}`,
          group: "Search results",
          title: clean,
          kind: isProj ? "project" : isLab ? "lab" : isBlog ? "post" : "page",
          icon: isProj ? (
            <FolderGit2 strokeWidth={1.75} />
          ) : isLab ? (
            <BookOpen strokeWidth={1.75} />
          ) : (
            <PenLine strokeWidth={1.75} />
          ),
          hint: isProj
            ? "Project"
            : isCcna
              ? "CCNA lab"
              : isLab
                ? "Lab"
                : isBlog
                  ? "Blog"
                  : undefined,
          action: () => navigateToUrl(r.url),
        });
      } else if (r.type === "heading") {
        if (clean === currentPageTitle) continue;
        fullTextEntries.push({
          id: `ft-heading-${r.id}`,
          group: "Search results",
          title: clean,
          indent: "heading",
          kind: "section",
          icon: <Hash strokeWidth={1.75} />,
          action: () => navigateToUrl(r.url),
        });
      } else if (r.type === "text") {
        if (clean === currentPageTitle) continue;
        fullTextEntries.push({
          id: `ft-text-${r.id}`,
          group: "Search results",
          title: clean,
          indent: "text",
          kind: "section",
          icon: <FileText strokeWidth={1.75} />,
          action: () => navigateToUrl(r.url),
        });
      }
    }

    const CONTENT_GROUPS = new Set(["Projects", "Lab guides", "Blog"]);
    const docUrlById = new Map<string, string>();
    for (const p of projects) {
      const target = p.page ?? p.docs ?? p.source ?? "#";
      docUrlById.set(`proj-${p.name}`, target);
    }
    for (const d of docs) {
      if (d.category === "project") docUrlById.set(`doc-proj-${d.href}`, d.href);
      else if (d.category === "lab") docUrlById.set(`doc-lab-${d.href}`, d.href);
      else if (d.category === "blog") docUrlById.set(`doc-blog-${d.href}`, d.href);
    }

    const commandMatches: CommandEntry[] = [];
    const localContentFallbacks: CommandEntry[] = [];

    for (const item of localMatches) {
      if (CONTENT_GROUPS.has(item.group)) {
        const href = docUrlById.get(item.id);
        if (href && seenFullTextPages.has(href)) continue;
        localContentFallbacks.push(item);
      } else {
        commandMatches.push(item);
      }
    }

    if (fullTextEntries.length === 0) {
      return isDocsRoute
        ? [...localContentFallbacks, ...commandMatches]
        : localMatches;
    }

    const exactCommandPrefix = commandMatches.filter((c) =>
      c.title.toLowerCase().startsWith(q)
    );
    const otherCommands = commandMatches.filter(
      (c) => !c.title.toLowerCase().startsWith(q)
    );

    if (!isDocsRoute && exactCommandPrefix.length > 0) {
      return [
        ...exactCommandPrefix,
        ...fullTextEntries,
        ...localContentFallbacks,
        ...otherCommands,
      ];
    }

    const exactActionOnly = exactCommandPrefix.filter(
      (c) => c.kind === "command"
    );
    const remainingCommands = commandMatches.filter(
      (c) => !exactActionOnly.includes(c)
    );

    return [
      ...exactActionOnly,
      ...fullTextEntries,
      ...localContentFallbacks,
      ...remainingCommands,
    ];
  }, [docs, entries, isDocsRoute, navigateToUrl, query, remoteResults]);

  const safeCursor = Math.min(cursor, Math.max(0, filtered.length - 1));
  const activeEntry = filtered[safeCursor];
  const activeKind: CommandKind = activeEntry?.kind ?? "page";

  const select = useCallback((item?: CommandEntry) => {
    if (!item) return;
    if (item.id !== "cmd-sound" && item.id !== "other-copy-email") {
      void playClickSound({ volume: 0.5 });
    }
    item.action();
  }, []);

  // Global Cmd/Ctrl+K, `/` slash, and `G > *` navigation chords
  useEffect(() => {
    if (!enableHotkeys) return;
    // Skip navigation shortcuts inside embedded preview iframes (chanhdai.com 2026-12-30 fix)
    const inIframe =
      typeof window !== "undefined" && window.self !== window.top;

    let gArmedUntil = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        handleOpenChange(!dialogOpen);
        return;
      }

      if (dialogOpen || inIframe) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      if (e.key === "/") {
        e.preventDefault();
        handleOpenChange(true);
        return;
      }

      const key = e.key.toLowerCase();
      const now = performance.now();

      if (now < gArmedUntil && CHORD_ROUTES[key]) {
        e.preventDefault();
        gArmedUntil = 0;
        void playClickSound({ volume: 0.45 });
        router.push(CHORD_ROUTES[key]!);
        return;
      }

      if (key === "g" && !e.shiftKey) {
        gArmedUntil = now + 850;
      } else {
        gArmedUntil = 0;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogOpen, enableHotkeys, handleOpenChange, router]);

  // Keep highlighted row visible when moving via keyboard
  useEffect(() => {
    if (!movedByKeys.current) return;
    movedByKeys.current = false;
    const list = listRef.current;
    if (!list) return;
    if (safeCursor === 0) {
      list.scrollTop = 0;
      return;
    }
    list
      .querySelector('[role="option"][aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [safeCursor]);

  const moveCursor = (next: (current: number) => number) => {
    if (filtered.length === 0) return;
    movedByKeys.current = true;
    setCursor((c) => {
      const base = Math.min(c, filtered.length - 1);
      return Math.max(0, Math.min(next(base), filtered.length - 1));
    });
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveCursor((c) => c + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveCursor((c) => c - 1);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      moveCursor((c) => c + 6);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      moveCursor((c) => c - 6);
    } else if (e.key === "Home" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      moveCursor(() => 0);
    } else if (e.key === "End" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      moveCursor(() => filtered.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(filtered[safeCursor]);
    }
  };

  return (
    <>
      <button
        type="button"
        data-slot="command-menu-trigger"
        onClick={() => handleOpenChange(true)}
        aria-label="Search"
        className={cn(
          "relative inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 text-muted-foreground transition-[color,background-color,scale] duration-150 ease-out select-none hover:bg-foreground/6 hover:text-foreground active:scale-[0.96]",
          triggerClassName
        )}
      >
        <SearchIcon className="size-4 shrink-0" />
        <span className="sr-only">Search…</span>
        <KbdGroup className="hidden md:inline-flex">
          <Kbd className={cn(isMac && "w-5 min-w-0")}>{isMac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd className="w-5 min-w-0">K</Kbd>
        </KbdGroup>
      </button>

      <Dialog.Root
        handle={dialogHandle}
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) close();
          else {
            lastPointer.current = { x: -1, y: -1 };
            setIsOpen(true);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 isolate z-80 bg-black/25 transition-opacity duration-150 dark:bg-black/48 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />

          <Dialog.Popup
            data-slot="command-dialog-content"
            initialFocus={inputRef}
            className={cn(
              "fixed top-14 left-1/2 z-90 w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-surface px-1 pt-0 pb-0 text-sm text-foreground shadow-[0_4px_10px_rgb(0_0_0/0.18)] outline-none sm:top-[14vh] dark:shadow-[0_4px_10px_rgb(0_0_0/0.42)]",
              "transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0"
            )}
          >
            <Dialog.Title className="sr-only">Command palette</Dialog.Title>
            <Dialog.Description className="sr-only">
              Search pages, lab guides, projects, blog posts, and site commands.
            </Dialog.Description>

            {/* Top search input row */}
            <div
              data-slot="command-input-wrapper"
              className="flex h-12 items-center gap-2.5 px-3"
            >
              {isSearching ? (
                <Loader2 className="size-4.5 shrink-0 animate-spin text-muted-foreground/70" />
              ) : (
                <SearchIcon className="size-4.5 shrink-0 text-muted-foreground/70" />
              )}
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCursor(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder={
                  isDocsRoute
                    ? "Search labs, projects, CLI snippets, or commands…"
                    : "Type a command or search…"
                }
                aria-label="Type a command or search"
                aria-autocomplete="list"
                aria-controls="command-results-list"
                className="flex h-10 w-full bg-transparent py-2 text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm"
              />
              <button
                type="button"
                onClick={close}
                aria-label="Close search"
                className="cursor-pointer rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:hidden"
              >
                Done
              </button>
            </div>

            {/* Inset results card with CSS scroll-driven top/bottom edge fade */}
            <div className="rounded-md bg-background ring-1 ring-border">
              <ul
                ref={listRef}
                id="command-results-list"
                role="listbox"
                aria-label="Command results"
                className="scroll-fade-effect-y max-h-80 min-h-64 scroll-py-2 overflow-x-hidden overflow-y-auto p-1.5 outline-none"
              >
                {filtered.length === 0 ? (
                  <li className="py-12 text-center text-sm text-muted-foreground">
                    {isSearching ? (
                      "Searching docs & posts…"
                    ) : (
                      <>No results found for &ldquo;{query}&rdquo;.</>
                    )}
                  </li>
                ) : (
                  filtered.map((item, i) => {
                    const showHeading =
                      i === 0 || filtered[i - 1]?.group !== item.group;
                    const isSelected = i === safeCursor;
                    const isSubMatch = Boolean(item.indent);

                    return (
                      <li key={item.id} role="presentation">
                        {showHeading ? (
                          <div
                            className={cn(
                              "px-2.5 pb-1 text-xs font-medium text-muted-foreground select-none",
                              i === 0 ? "pt-1.5" : "pt-3"
                            )}
                          >
                            {item.group}
                          </div>
                        ) : null}

                        <button
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => select(item)}
                          onPointerMove={(e) => {
                            if (e.pointerType !== "mouse") return;
                            const last = lastPointer.current;
                            if (e.clientX === last.x && e.clientY === last.y) {
                              return;
                            }
                            lastPointer.current = {
                              x: e.clientX,
                              y: e.clientY,
                            };
                            if (last.x === -1) return;
                            if (i !== safeCursor) setCursor(i);
                          }}
                          className={cn(
                            "relative flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2.5 text-left outline-none select-none",
                            isSubMatch
                              ? "min-h-8 py-1.5 pl-7 text-xs"
                              : "min-h-9 py-2 text-sm",
                            "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='h-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
                            isSelected
                              ? "bg-muted text-foreground"
                              : isSubMatch
                                ? "text-muted-foreground"
                                : "text-foreground/90"
                          )}
                        >
                          {isSubMatch ? (
                            <span
                              aria-hidden
                              className="pointer-events-none absolute inset-y-0 left-4 w-px bg-border"
                            />
                          ) : null}

                          {item.icon}

                          <span
                            className={cn(
                              "min-w-0 flex-1",
                              item.indent === "text"
                                ? "line-clamp-2 leading-relaxed"
                                : "line-clamp-1",
                              item.indent === "heading" &&
                                "font-medium text-foreground/90"
                            )}
                          >
                            {query.trim()
                              ? highlightMatches(item.title, query)
                              : item.title}
                          </span>

                          {item.shortcut ? (
                            <span className="ml-auto shrink-0 font-mono text-xs tracking-[0.2em] text-muted-foreground max-sm:hidden">
                              <code>{item.shortcut}</code>
                            </span>
                          ) : item.hint ? (
                            <span className="ml-auto max-w-44 shrink-0 truncate text-xs text-muted-foreground tabular-nums max-sm:hidden">
                              {item.hint}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>

            {/* Bottom contextual footer bar */}
            <div className="flex h-10 items-center justify-between gap-2 px-3.5 text-xs font-medium text-muted-foreground">
              <div className="flex items-center gap-2.5">
                <RNMark className="h-3.5 w-auto opacity-80" />
                {feedback ? (
                  <span className="text-foreground">{feedback}</span>
                ) : null}
              </div>

              <div className="flex items-center gap-3 max-sm:hidden">
                <div className="flex items-center gap-1.5">
                  <span className="text-foreground/85">
                    {ENTER_ACTION_LABELS[activeKind]}
                  </span>
                  <Kbd>
                    <CornerDownLeftIcon className="size-3" />
                  </Kbd>
                </div>

                <span className="h-3.5 w-px bg-border" aria-hidden />

                <div className="flex items-center gap-1.5">
                  <span>Exit</span>
                  <Kbd>Esc</Kbd>
                </div>
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
