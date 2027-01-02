"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  EthernetPort,
  ExternalLink,
  FileCodeIcon,
  FileText,
  FolderGit2,
  MessageSquareCode,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Square,
  WrapTextIcon,
  X,
} from "lucide-react";
import RNMark from "@/components/rn-mark";
import Tooltip from "@/components/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import { cn } from "@/lib/cn";
import {
  playClickSound,
  playCopySuccessSound,
} from "@/lib/soundcn/sound-engine";

export const OPEN_ASK_AI_EVENT = "ds:open-ask-ai";

export function triggerDocsAskAi() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_ASK_AI_EVENT));
  }
}

export function AskAiPageButton() {
  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      onClick={() => {
        void playClickSound({ volume: 0.4 });
        triggerDocsAskAi();
      }}
      className="cursor-pointer gap-1.5 active:scale-[0.96]"
    >
      <MessageSquareCode className="size-3.5 text-muted-foreground" />
      <span>Ask AI</span>
    </Button>
  );
}

const ICON_SPRING = { type: "spring", duration: 0.3, bounce: 0 } as const;

/** Contextual icon cross-fade (scale 0.25->1, opacity 0->1, blur 4px->0px, bounce 0). */
function CopyCheckIcon({
  copied,
  className = "size-3.5",
}: {
  copied: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center",
        className
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {copied ? (
          <motion.span
            key="check"
            initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            transition={ICON_SPRING}
            className="inline-flex items-center justify-center text-foreground"
          >
            <Check className={className} />
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            transition={ICON_SPRING}
            className="inline-flex items-center justify-center"
          >
            <Copy className={className} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

const markdownCache = new Map<string, string>();
const clientAnswerCache = new Map<string, string>();
const CANONICAL_ORIGIN = "https://www.rajkumarneupane.com";

const LAB_PROMPTS = [
  "Summarize the topology, VLANs, and IP addressing in this lab",
  "Walk through the exact CLI commands used on this page",
  "How does this guide verify and troubleshoot the setup?",
  "List the prerequisites and outcome documented for this lab",
];

const PROJECT_PROMPTS = [
  "Summarize how this project works from its docs",
  "What stack, deployment, or setup details are documented here?",
  "What problem did this project solve and how is it structured?",
];

const OVERVIEW_PROMPTS = [
  "List the networking, Windows, and homelab guides available here",
  "Which projects are active vs retired in these docs?",
  "Summarize what each section on this page covers",
];

function docsMarkdownEndpoint(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/docs/labs";
  if (clean.startsWith("/docs/")) {
    const rest = clean.slice("/docs/".length);
    return `/llms.mdx/docs/${rest}/content.md`;
  }
  return `${clean}.md`;
}

function extractMarkdownTitle(md: string, fallbackPath: string): string {
  const firstHeading = md.match(/^#\s+(.+?)(?:\s+\(https?:\/\/[^)]+\))?\s*$/m);
  if (firstHeading?.[1]) return firstHeading[1].trim();
  const seg = fallbackPath.split("/").filter(Boolean).at(-1) ?? "Documentation";
  return seg.replace(/-/g, " ");
}

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
};

/**
 * Renders fenced CLI / config blocks using the site's actual `CodeBlock` primitive
 * (`src/components/ui/code-block.tsx`) — matching MdxCodeBlock on every lab & project page.
 */
function AssistantCodeBlock({ lang, code }: { lang: string; code: string }) {
  const [wrap, setWrap] = useState(false);
  const lineCount = useMemo(
    () => (code ? code.replace(/\n$/, "").split("\n").length : 0),
    [code]
  );

  return (
    <CodeBlock size="sm" className="my-2">
      <CodeBlockHeader>
        <CodeBlockTitle>
          <FileCodeIcon aria-hidden />
          <span className="truncate">{lang || "cli"}</span>
        </CodeBlockTitle>
        <CodeBlockActions>
          <Tooltip
            label={wrap ? "Unwrap lines" : "Wrap lines"}
            side="bottom"
            align="end"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Toggle line wrap"
              aria-pressed={wrap}
              className="aria-pressed:bg-muted aria-pressed:text-foreground"
              onClick={() => setWrap((v) => !v)}
            >
              <WrapTextIcon />
            </Button>
          </Tooltip>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent
        wrap={wrap}
        lineNumbers={lineCount >= 6}
        className="text-[11.5px] tabular-nums"
      >
        {code}
      </CodeBlockContent>
    </CodeBlock>
  );
}

// Strict link allowlist: only render internal /docs/* routes or Rajkumar's own project URLs
function isAllowlistedExternalUrl(href: string): boolean {
  return /^https:\/\/(?:github\.com\/raiz-toff\/|marrowdiagram\.vercel\.app\b|(?:www\.)?rajkumarneupane\.com\/docs\b)/i.test(
    href
  );
}

// Matches `.prose a` in globals.css (Chromatic Night Blue, 1px underline at 3px offset)
const PROSE_LINK_CLASS =
  "text-link underline decoration-link/45 decoration-1 underline-offset-3 transition-colors duration-180 hover:decoration-link";

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokenRegex =
    /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-xs border border-border bg-muted px-1 py-0.25 font-mono text-[11px] text-foreground tabular-nums"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-medium text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (
      part.startsWith("*") &&
      part.endsWith("*") &&
      !part.startsWith("**") &&
      part.length > 2
    ) {
      return (
        <em key={idx} className="italic text-foreground/90">
          {part.slice(1, -1)}
        </em>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1] ?? "";
      const href = (linkMatch[2] ?? "").trim();
      if (href.startsWith("/docs/") || href === "/docs") {
        return (
          <Link key={idx} href={href} className={PROSE_LINK_CLASS}>
            {label}
          </Link>
        );
      }
      if (isAllowlistedExternalUrl(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={PROSE_LINK_CLASS}
          >
            {label}
          </a>
        );
      }
      return <span key={idx}>{label}</span>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function parseTableCells(row: string): string[] {
  const trimmed = row.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((c) => c.trim());
}

function isTableSeparator(row: string): boolean {
  const trimmed = row.trim();
  return /^\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function extractCitedDocLinks(
  content: string,
  currentPath: string
): { label: string; href: string }[] {
  const seen = new Set<string>();
  const out: { label: string; href: string }[] = [];
  const linkRe = /\[([^\]]+)\]\((\/docs\/[^)\s]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(content)) !== null) {
    const label = (m[1] ?? "").trim();
    const href = (m[2] ?? "").trim();
    const baseHref = href.split("#")[0] ?? href;
    if (!label || !href || baseHref === currentPath || seen.has(href)) continue;
    seen.add(href);
    out.push({ label, href });
  }
  return out.slice(0, 4);
}

function AssistantMarkdown({
  content,
  streaming,
  currentPath,
}: {
  content: string;
  streaming?: boolean;
  currentPath: string;
}) {
  // Supports live unclosed ``` fences mid-stream so CLI blocks render inside CodeBlock immediately
  const blocks = useMemo(() => {
    const out: (
      | { kind: "code"; lang: string; code: string }
      | { kind: "prose"; text: string }
    )[] = [];
    const fenceRegex = /```([\w-]*)\n([\s\S]*?)(?:```|$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = fenceRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        out.push({ kind: "prose", text: content.slice(lastIndex, match.index) });
      }
      out.push({
        kind: "code",
        lang: match[1] ?? "",
        code: (match[2] ?? "").replace(/\n$/, ""),
      });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < content.length) {
      out.push({ kind: "prose", text: content.slice(lastIndex) });
    }
    return out;
  }, [content]);

  const citedDocs = useMemo(
    () => (streaming ? [] : extractCitedDocLinks(content, currentPath)),
    [content, currentPath, streaming]
  );

  const isScopeNotice = content.startsWith(
    "I only answer questions based on the labs and projects documented on this site"
  );

  if (isScopeNotice) {
    return (
      <div className="rounded-md border border-border bg-surface px-3 py-2.5 text-xs/relaxed text-pretty text-muted-foreground">
        {content}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 text-[12.5px] leading-relaxed text-pretty text-foreground/92">
      {blocks.map((block, bIdx) => {
        if (block.kind === "code") {
          return (
            <AssistantCodeBlock
              key={bIdx}
              lang={block.lang}
              code={block.code}
            />
          );
        }

        const lines = block.text.split("\n");
        const elements: React.ReactNode[] = [];
        let listItems: { ordered: boolean; items: string[] } | null = null;
        let idx = 0;

        const flushList = (keyPrefix: string) => {
          if (!listItems) return;
          if (listItems.ordered) {
            // Matches `.lab-step-mark` numbered step badges on lab guides
            elements.push(
              <ol key={keyPrefix} className="my-1.5 list-none space-y-2 pl-0">
                {listItems.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span
                      aria-hidden
                      className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-sm border border-border bg-card font-mono text-[11px] leading-none text-muted-foreground tabular-nums"
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      {renderInlineMarkdown(item)}
                    </span>
                  </li>
                ))}
              </ol>
            );
          } else {
            elements.push(
              <ul
                key={keyPrefix}
                className="my-1.5 list-disc space-y-1 pl-4 marker:text-muted-foreground"
              >
                {listItems.items.map((item, i) => (
                  <li key={i} className="pl-0.5">
                    {renderInlineMarkdown(item)}
                  </li>
                ))}
              </ul>
            );
          }
          listItems = null;
        };

        while (idx < lines.length) {
          const rawLine = lines[idx] ?? "";
          const line = rawLine.trim();

          if (!line) {
            flushList(`${bIdx}-list-${idx}`);
            idx++;
            continue;
          }

          // GFM table rendered inside the site's `Card` primitive
          if (
            line.includes("|") &&
            idx + 1 < lines.length &&
            isTableSeparator(lines[idx + 1] ?? "")
          ) {
            flushList(`${bIdx}-list-${idx}`);
            const headers = parseTableCells(line);
            const rows: string[][] = [];
            idx += 2;
            while (idx < lines.length && (lines[idx] ?? "").trim().includes("|")) {
              const rLine = (lines[idx] ?? "").trim();
              if (!isTableSeparator(rLine)) {
                rows.push(parseTableCells(rLine));
              }
              idx++;
            }
            elements.push(
              <Card
                key={`${bIdx}-tbl-${idx}`}
                size="sm"
                className="my-2 gap-0 overflow-x-auto py-0"
              >
                <table className="w-full border-collapse text-left text-[11.5px] tabular-nums">
                  <thead>
                    <tr className="border-b border-border bg-muted/45">
                      {headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-2.5 py-1.5 font-mono text-[11px] font-medium text-foreground"
                        >
                          {renderInlineMarkdown(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r, rIdx) => (
                      <tr key={rIdx}>
                        {headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-2.5 py-1.5 text-foreground/90"
                          >
                            {renderInlineMarkdown(r[cIdx] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            );
            continue;
          }

          const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
          if (headingMatch) {
            flushList(`${bIdx}-list-${idx}`);
            elements.push(
              <h4
                key={`${bIdx}-h-${idx}`}
                className="pt-1.5 text-[13px] font-medium tracking-[-0.015em] text-balance text-foreground"
              >
                {renderInlineMarkdown(headingMatch[2] ?? "")}
              </h4>
            );
            idx++;
            continue;
          }

          // Matches `.prose blockquote` in globals.css (--surface + uniform 1px --border + --radius-md)
          const quoteMatch = line.match(/^>\s?(.*)$/);
          if (quoteMatch) {
            flushList(`${bIdx}-list-${idx}`);
            elements.push(
              <blockquote
                key={`${bIdx}-q-${idx}`}
                className="rounded-md border border-border bg-surface px-3 py-2 text-xs/relaxed text-muted-foreground"
              >
                {renderInlineMarkdown(quoteMatch[1] ?? "")}
              </blockquote>
            );
            idx++;
            continue;
          }

          const bulletMatch = line.match(/^[-*]\s+(.+)$/);
          if (bulletMatch) {
            if (!listItems || listItems.ordered) {
              flushList(`${bIdx}-list-${idx}`);
              listItems = { ordered: false, items: [] };
            }
            listItems.items.push(bulletMatch[1] ?? "");
            idx++;
            continue;
          }

          const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
          if (orderedMatch) {
            if (!listItems || !listItems.ordered) {
              flushList(`${bIdx}-list-${idx}`);
              listItems = { ordered: true, items: [] };
            }
            listItems.items.push(orderedMatch[1] ?? "");
            idx++;
            continue;
          }

          flushList(`${bIdx}-list-${idx}`);
          elements.push(
            <p key={`${bIdx}-p-${idx}`}>{renderInlineMarkdown(line)}</p>
          );
          idx++;
        }

        flushList(`${bIdx}-list-end`);
        return <React.Fragment key={bIdx}>{elements}</React.Fragment>;
      })}

      {streaming ? (
        <span
          aria-hidden
          className="inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse rounded-xs bg-foreground/60"
        />
      ) : null}

      {/* Cited /docs/* page cards using the site's Badge & Mira link pills */}
      {citedDocs.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {citedDocs.map((doc) => {
            const isProj = doc.href.startsWith("/docs/projects");
            const Icon = isProj ? FolderGit2 : EthernetPort;
            return (
              <Link
                key={doc.href}
                href={doc.href}
                className="group inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                <Icon className="size-3 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{doc.label}</span>
                <ArrowUpRight className="size-3 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function AssistantTurnRow({
  msg,
  isLastStreaming,
  currentPath,
  onRetry,
}: {
  msg: ChatMessage;
  isLastStreaming: boolean;
  currentPath: string;
  onRetry?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="group/msg flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <RNMark variant="small" className="size-3.5 shrink-0" />
          <span>Docs Assistant</span>
        </span>

        {msg.content && !isLastStreaming ? (
          <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover/msg:opacity-100 focus-within:opacity-100">
            {msg.error && onRetry ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={onRetry}
                className="cursor-pointer font-mono text-[10.5px] text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="size-2.5" />
                <span>Retry</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(msg.content);
                    void playCopySuccessSound();
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1600);
                  } catch {
                    // ignore
                  }
                }}
                aria-label="Copy response"
                className="cursor-pointer font-mono text-[10.5px] text-muted-foreground hover:text-foreground"
              >
                <CopyCheckIcon copied={copied} className="size-2.5" />
                <span>{copied ? "Copied" : "Copy"}</span>
              </Button>
            )}
          </div>
        ) : null}
      </div>

      {msg.content ? (
        msg.error ? (
          <Card size="sm" className="gap-2 px-3 py-2.5">
            <p className="text-xs/relaxed text-destructive">{msg.content}</p>
            {onRetry ? (
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onRetry}
                  className="cursor-pointer font-mono"
                >
                  <RefreshCw className="size-3" />
                  <span>Try again</span>
                </Button>
              </div>
            ) : null}
          </Card>
        ) : (
          <AssistantMarkdown
            content={msg.content}
            streaming={isLastStreaming}
            currentPath={currentPath}
          />
        )
      ) : (
        <div className="flex items-center gap-2 py-1 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1" aria-hidden>
            <span className="size-1.5 animate-pulse rounded-xs bg-foreground/50" />
            <span className="size-1.5 animate-pulse rounded-xs bg-foreground/50 [animation-delay:150ms]" />
            <span className="size-1.5 animate-pulse rounded-xs bg-foreground/50 [animation-delay:300ms]" />
          </span>
          <span>Checking published docs…</span>
        </div>
      )}
    </div>
  );
}

type ExternalProvider = "gemini" | "chatgpt" | "claude";

export function DocsAskAiPanel({ onClose }: { onClose: () => void }) {
  const pathname = usePathname() ?? "/docs/labs";
  const cleanPath = pathname.replace(/\/+$/, "") || "/docs/labs";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [fetchedMarkdown, setFetchedMarkdown] = useState<{
    path: string;
    text: string;
  } | null>(null);
  const markdown =
    markdownCache.get(cleanPath) ??
    (fetchedMarkdown?.path === cleanPath ? fetchedMarkdown.text : "");
  const [copiedMd, setCopiedMd] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const msgSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetch("/api/chat")
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((data: { configured?: boolean }) => {
        if (active) setApiConfigured(Boolean(data.configured));
      })
      .catch(() => {
        if (active) setApiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (markdownCache.has(cleanPath)) return;
    const controller = new AbortController();
    fetch(docsMarkdownEndpoint(cleanPath), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        markdownCache.set(cleanPath, text);
        if (!controller.signal.aborted) {
          setFetchedMarkdown({ path: cleanPath, text });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [cleanPath]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(120, Math.max(28, el.scrollHeight))}px`;
  }, [input]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 52;
    stickToBottomRef.current = nearBottom;
    setShowScrollBottom(!nearBottom && el.scrollHeight > el.clientHeight + 80);
  };

  const scrollToBottom = (smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottomRef.current = true;
    setShowScrollBottom(false);
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "instant",
    });
  };

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "instant" });
  }, [messages, isStreaming]);

  const isOverview =
    cleanPath === "/docs" ||
    cleanPath === "/docs/labs" ||
    cleanPath === "/docs/projects";
  const isProject = cleanPath.startsWith("/docs/projects/");

  const starterPrompts = isOverview
    ? OVERVIEW_PROMPTS
    : isProject
      ? PROJECT_PROMPTS
      : LAB_PROMPTS;

  const pageTitle = useMemo(
    () => extractMarkdownTitle(markdown, cleanPath),
    [cleanPath, markdown]
  );

  const lineCount = useMemo(
    () => (markdown ? markdown.split("\n").length : 0),
    [markdown]
  );

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const sendMessage = async (rawText: string, baseHistory?: ChatMessage[]) => {
    const text = rawText.trim();
    if (!text || isStreaming) return;

    void playClickSound({ volume: 0.4 });
    stickToBottomRef.current = true;

    const historySource = baseHistory ?? messages;
    const seq = ++msgSeqRef.current;
    const userMsg: ChatMessage = {
      id: `u-${seq}`,
      role: "user",
      content: text,
    };
    const assistantId = `a-${seq}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    const nextHistory = [...historySource, userMsg];
    const clientCacheKey =
      nextHistory.length <= 3
        ? `${cleanPath}||${nextHistory
            .map(
              (m) =>
                `${m.role}:${m.content.toLowerCase().replace(/\s+/g, " ").trim()}`
            )
            .join("|")}`
        : null;

    if (clientCacheKey && clientAnswerCache.has(clientCacheKey)) {
      const cachedReply = clientAnswerCache.get(clientCacheKey)!;
      setMessages([
        ...nextHistory,
        { id: assistantId, role: "assistant", content: cachedReply },
      ]);
      setInput("");
      return;
    }

    setMessages([...nextHistory, assistantMsg]);
    setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-ask-ai-request": "1",
        },
        body: JSON.stringify({
          pathname: cleanPath,
          messages: nextHistory
            .filter((m) => !m.error)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let errText = "Could not reach Gemini API.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // fallback
        }
        if (res.status === 503) setApiConfigured(false);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: errText, error: true } : m
          )
        );
        setIsStreaming(false);
        return;
      }

      setApiConfigured(true);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const snapshot = accumulated;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: snapshot } : m
          )
        );
      }
      accumulated += decoder.decode();
      if (accumulated) {
        if (clientCacheKey) {
          clientAnswerCache.set(clientCacheKey, accumulated);
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: accumulated } : m
          )
        );
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: "Connection interrupted while streaming.",
                  error: true,
                }
              : m
          )
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsStreaming(false);
    }
  };

  const retryLastTurn = () => {
    if (isStreaming || messages.length < 2) return;
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf("user");
    if (lastUserIdx === -1) return;
    const userPrompt = messages[lastUserIdx]?.content ?? "";
    const prior = messages.slice(0, lastUserIdx);
    void sendMessage(userPrompt, prior);
  };

  const canonicalMdUrl = `${CANONICAL_ORIGIN}${cleanPath}.md`;

  const handleCopyFullMd = async () => {
    try {
      const prompt = input.trim()
        ? `${input.trim()}\n\nSource: ${canonicalMdUrl}\n\n---\n\n${markdown}`
        : markdown || canonicalMdUrl;
      await navigator.clipboard.writeText(prompt);
      void playCopySuccessSound();
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleOpenExternal = async (provider: ExternalProvider) => {
    void playClickSound({ volume: 0.35 });
    setMenuOpen(false);
    const q =
      input.trim() ||
      `Answer strictly based on "${pageTitle}" (${canonicalMdUrl}):`;
    try {
      await navigator.clipboard.writeText(
        `${q}\n\nSource: ${canonicalMdUrl}${markdown ? `\n\n---\n\n${markdown}` : ""}`
      );
    } catch {
      // proceed
    }
    if (provider === "gemini") {
      window.open(
        "https://gemini.google.com/app",
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    const snippet = markdown ? `\n\n---\n${markdown.slice(0, 2800)}` : "";
    const urlQuery = `${q}\n\nReference: ${canonicalMdUrl}${snippet}`;
    const target =
      provider === "chatgpt"
        ? `https://chatgpt.com/?${new URLSearchParams({ hints: "search", q: urlQuery }).toString()}`
        : `https://claude.ai/new?${new URLSearchParams({ q: urlQuery }).toString()}`;
    window.open(target, "_blank", "noopener,noreferrer");
  };

  const headerIconBtn =
    "relative inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-[background-color,color,transform] duration-150 after:absolute after:-inset-0.75 after:content-[''] hover:bg-muted hover:text-foreground active:scale-[0.96]";

  return (
    <div className="relative flex h-full flex-col bg-background text-foreground">
      {/* Header matching the site's base-mira toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <RNMark variant="small" className="size-4 shrink-0" />
          <span className="heading-serif truncate text-[16px] leading-none text-foreground">
            Ask AI
          </span>
          <Badge variant="outline" className="font-mono">
            Docs only
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyFullMd}
            title="Copy page Markdown"
            aria-label="Copy page Markdown"
            className={headerIconBtn}
          >
            <CopyCheckIcon copied={copiedMd} className="size-3.5" />
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                void playClickSound({ volume: 0.35 });
                setMenuOpen((v) => !v);
              }}
              title="Open in external AI"
              aria-label="Open in external AI"
              aria-expanded={menuOpen}
              className={headerIconBtn}
            >
              <MoreHorizontal className="size-4" />
            </button>

            {menuOpen ? (
              <div className="menu-pop absolute top-full right-0 z-50 mt-1.5 w-48 rounded-lg bg-popover p-1 shadow-md ring-1 ring-foreground/10 dark:ring-white/12">
                <div className="px-2 py-1 font-mono text-[10px] text-muted-foreground">
                  Open with Markdown copied
                </div>
                {(["gemini", "claude", "chatgpt"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleOpenExternal(p)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <span>
                      {p === "gemini"
                        ? "Open in Gemini"
                        : p === "claude"
                          ? "Open in Claude"
                          : "Open in ChatGPT"}
                    </span>
                    <ExternalLink className="size-3 text-muted-foreground" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {messages.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                void playClickSound({ volume: 0.35 });
                stopStreaming();
                setMessages([]);
              }}
              title="New conversation"
              aria-label="New conversation"
              className={headerIconBtn}
            >
              <RotateCcw className="size-3.5" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              void playClickSound({ volume: 0.4 });
              stopStreaming();
              onClose();
            }}
            title="Close panel"
            aria-label="Close Ask AI panel"
            className={headerIconBtn}
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Scrollable conversation canvas */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative flex flex-1 flex-col gap-4 overflow-y-auto px-3.5 py-3.5"
      >
        {/* Active page grounding Card */}
        <Card size="sm" className="flex-row items-center justify-between gap-2 px-2.5 py-1.5">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs">
            <FileText
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <span className="truncate font-medium text-foreground">
              {pageTitle}
            </span>
          </span>
          {lineCount > 0 ? (
            <Badge variant="secondary" className="shrink-0 font-mono tabular-nums">
              {lineCount}L
            </Badge>
          ) : null}
        </Card>

        {messages.length === 0 ? (
          <div className="my-auto flex flex-col gap-3.5 py-2">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              className="space-y-1"
            >
              <h3 className="heading-serif text-lg text-balance text-foreground">
                {isOverview
                  ? "Explore documented labs & projects"
                  : isProject
                    ? "Ask about this project's docs"
                    : "Ask about this lab guide"}
              </h3>
              <p className="text-xs leading-relaxed text-pretty text-muted-foreground">
                Closed-book on Rajkumar&apos;s published docs only — answers
                strictly from documented CLI configs, topologies, and project
                pages.
              </p>
            </motion.div>

            {apiConfigured === false ? (
              <Card size="sm" className="bg-surface px-3 py-2.5">
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">
                    GEMINI_API_KEY not detected:
                  </span>{" "}
                  add it to{" "}
                  <code className="font-mono text-foreground">.env.local</code>,
                  or use <strong className="text-foreground">···</strong> above
                  to open externally.
                </p>
              </Card>
            ) : null}

            <div className="flex flex-col gap-1.5">
              {starterPrompts.map((prompt, i) => (
                <motion.button
                  key={prompt}
                  type="button"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: 0.04 * (i + 1),
                    ease: [0.2, 0, 0, 1],
                  }}
                  onClick={() => {
                    if (apiConfigured === false) {
                      setInput(prompt);
                      inputRef.current?.focus();
                    } else {
                      void sendMessage(prompt);
                    }
                  }}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-left text-xs leading-snug text-pretty text-foreground/90 transition-[background-color,border-color,transform] duration-150 hover:border-foreground/20 hover:bg-muted hover:text-foreground active:scale-[0.98]"
                >
                  <span>{prompt}</span>
                  <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                </motion.button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 pb-1">
            {messages.map((msg, idx) =>
              msg.role === "user" ? (
                <div
                  key={msg.id}
                  className="max-w-[88%] self-end rounded-lg border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-pretty text-foreground"
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              ) : (
                <AssistantTurnRow
                  key={msg.id}
                  msg={msg}
                  isLastStreaming={
                    isStreaming && idx === messages.length - 1
                  }
                  currentPath={cleanPath}
                  onRetry={
                    idx === messages.length - 1 ? retryLastTurn : undefined
                  }
                />
              )
            )}
          </div>
        )}
      </div>

      {/* Floating scroll-to-bottom pill */}
      <AnimatePresence>
        {showScrollBottom ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
            onClick={() => scrollToBottom(true)}
            aria-label="Scroll to latest message"
            className="absolute right-4 bottom-20 z-20 inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-border bg-popover px-2 font-mono text-[10.5px] text-foreground shadow-sm transition-transform active:scale-[0.96]"
          >
            <ArrowDown className="size-3" />
            <span>Latest</span>
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* Concentric Mira composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="shrink-0 border-t border-border bg-background px-3 pt-2.5 pb-2"
      >
        <div className="flex items-end gap-1.5 rounded-lg border border-border bg-surface p-1.5 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-ring">
          <textarea
            ref={inputRef}
            rows={1}
            maxLength={500}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder="Ask only about these documented labs & projects…"
            aria-label="Ask AI about this documentation page"
            className="max-h-[120px] min-h-[28px] flex-1 resize-none bg-transparent px-1.5 py-1 text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={stopStreaming}
              aria-label="Stop response"
              className="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm bg-muted text-foreground transition-[background-color,transform] duration-150 after:absolute after:-inset-1.5 after:content-[''] hover:bg-foreground/15 active:scale-[0.96]"
            >
              <Square className="size-3 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send question"
              className="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm bg-primary text-primary-foreground transition-[opacity,transform] duration-150 after:absolute after:-inset-1.5 after:content-[''] hover:opacity-90 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-35"
            >
              <ArrowUp className="size-3.5" />
            </button>
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between px-0.5 font-mono text-[10px] text-muted-foreground/75">
          <span>Enter to send · Shift+Enter newline</span>
          <span>Closed-book docs</span>
        </div>
      </form>
    </div>
  );
}
