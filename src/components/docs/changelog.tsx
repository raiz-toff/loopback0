"use client";

import * as React from "react";
import { ChevronDownIcon, ExternalLinkIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** One release item when rendering `<Changelog items={...} />` from data. */
export interface ChangelogItem {
  id?: string;
  version?: string;
  date: string;
  title: string;
  summary?: React.ReactNode;
  changes?: React.ReactNode[];
  tags?: string[];
  commit?: string;
  href?: string;
  latest?: boolean;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

/** Props for `<ChangelogEntry />` inside MDX or JSX. */
export interface ChangelogEntryProps {
  id?: string;
  /** Optional version tag shown in monospace, e.g. `"v0.2.0"`. */
  version?: string;
  /** Release or update date, e.g. `"2026-12-22"`. */
  date: string;
  /** Sentence-case release headline. */
  title: string;
  /** Optional short one-line summary above the bullet list. */
  summary?: React.ReactNode;
  /** Optional data-driven bullet list (omit when passing Markdown bullets as children). */
  changes?: React.ReactNode[];
  /** Optional short scope tags, e.g. `["Windows", "DPAPI"]`. */
  tags?: string[];
  /** Optional short commit hash or PR label, e.g. `"8708a9b"`. */
  commit?: string;
  /** Optional external link (commit, release tag, or PR URL). */
  href?: string;
  /** Marks this entry's 5×5px square PCB via rail node as filled (`bg-fd-foreground`). */
  latest?: boolean;
  /** Allow clicking the release header to expand or collapse its notes. Defaults to `true`. */
  collapsible?: boolean;
  /** Initial expanded state when collapsible. Controlled automatically by `<Changelog defaultOpen>` when omitted. */
  defaultOpen?: boolean;
  children?: React.ReactNode;
  className?: string;
}

/** Controls which entries start open by default inside `<Changelog>`. */
export type ChangelogDefaultOpen = "latest" | "all" | "none";

/** Props for `<Changelog />`. */
export interface ChangelogProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Optional heading rendered inside the block when no Markdown H2 precedes it. */
  title?: React.ReactNode;
  /** Optional data-driven entries; omit when composing `<ChangelogEntry>` children in MDX. */
  items?: ChangelogItem[];
  /** Which collapsible entries start expanded when an entry omits `defaultOpen`. Defaults to `"latest"`. */
  defaultOpen?: ChangelogDefaultOpen;
  /** Number of releases shown before collapsing older entries behind a bottom toggle. */
  initialVisible?: number;
  /** Automatically highlight the first entry's rail node when none sets `latest`. Defaults to `true`. */
  highlightLatest?: boolean;
  /** Wrap the rail in a single hairline card frame. Defaults to `false` (proximity rail). */
  framed?: boolean;
}

function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Single dated, collapsible release or update along a `<Changelog>` rail.
 *
 * @param props - Release metadata (`version`, `date`, `title`, `commit`, `href`, `tags`) and short MDX `children`.
 * @returns An accessible `<article>` aligned to the parent 1px timeline spine.
 */
export function ChangelogEntry({
  id,
  version,
  date,
  title,
  summary,
  changes,
  tags,
  commit,
  href,
  latest = false,
  collapsible = true,
  defaultOpen = false,
  children,
  className,
}: ChangelogEntryProps) {
  const entryId = id ?? slugifyId(`changelog-${version ?? date}-${title}`);
  const panelId = `${entryId}-panel`;
  const hasBody = Boolean(summary || (changes && changes.length > 0) || children);
  const canCollapse = collapsible && hasBody;
  const [open, setOpen] = React.useState(canCollapse ? defaultOpen : true);

  return (
    <article
      id={entryId}
      aria-labelledby={`${entryId}-title`}
      className={cn("relative pl-7 pb-5 last:pb-0", className)}
    >
      {/* Square PCB via rail node with a 3px background halo so the 1px vertical spine pauses cleanly around it */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-[1.5px] top-2.5 size-[5px] outline outline-[3px] outline-fd-background",
          latest
            ? "bg-fd-foreground"
            : "border border-fd-foreground/35 bg-fd-background"
        )}
      />

      <header
        className={cn(
          "not-prose group relative -mx-2 flex items-start justify-between gap-3 rounded-md px-2 py-1.5 transition-colors duration-150",
          canCollapse && "hover:bg-fd-muted/40"
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 leading-none">
            {version && (
              <span className="inline-flex h-[1.375rem] items-center rounded-sm border border-fd-border bg-fd-card px-2 font-mono text-xs font-medium text-fd-foreground tabular-nums">
                {version}
              </span>
            )}
            <time
              dateTime={date}
              className="font-mono text-xs text-fd-muted-foreground tabular-nums"
            >
              {date}
            </time>
            {commit &&
              (href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-10 inline-flex h-[1.375rem] items-center gap-1 rounded-sm px-1.5 font-mono text-xs text-fd-primary underline-offset-[3px] transition-colors duration-150 hover:bg-fd-muted/60 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span>{commit}</span>
                  <ExternalLinkIcon aria-hidden="true" className="size-3" strokeWidth={1.5} />
                </a>
              ) : (
                <span className="inline-flex h-[1.375rem] items-center rounded-sm border border-fd-border bg-fd-card px-1.5 font-mono text-xs text-fd-muted-foreground">
                  {commit}
                </span>
              ))}
            {tags?.map((tag) => (
              <span
                key={tag}
                className="inline-flex h-[1.375rem] items-center rounded-sm border border-fd-border bg-fd-secondary/60 px-1.5 font-mono text-[11px] text-fd-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>

          <h3
            id={`${entryId}-title`}
            className="mt-1.5 text-base font-medium leading-snug tracking-tight text-fd-foreground"
          >
            {canCollapse ? (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((prev) => !prev)}
                className="cursor-pointer text-left text-fd-foreground after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
              >
                {title}
              </button>
            ) : href && !commit ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-fd-foreground underline decoration-fd-border underline-offset-[3px] transition-colors duration-150 hover:text-fd-primary hover:decoration-fd-primary focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span>{title}</span>
                <ExternalLinkIcon aria-hidden="true" className="size-3.5 text-fd-muted-foreground" strokeWidth={1.5} />
              </a>
            ) : (
              title
            )}
          </h3>
        </div>

        {canCollapse && (
          <ChevronDownIcon
            aria-hidden="true"
            strokeWidth={1.5}
            className={cn(
              "mt-1 size-4 shrink-0 text-fd-muted-foreground transition-transform duration-[250ms] ease-[cubic-bezier(0.2,0,0,1)] group-hover:text-fd-foreground motion-reduce:transition-none",
              open && "rotate-180"
            )}
          />
        )}
      </header>

      {hasBody && (
        <div
          id={panelId}
          inert={canCollapse ? !open : undefined}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-[250ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
            !canCollapse || open
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="pt-1.5">
              {summary && (
                <p className="not-prose max-w-[65ch] text-sm leading-relaxed text-fd-muted-foreground">
                  {summary}
                </p>
              )}

              {changes && changes.length > 0 && (
                <ul className="not-prose mt-1.5 max-w-[65ch] list-disc space-y-1 pl-4 text-sm leading-relaxed text-fd-muted-foreground marker:text-fd-border first:mt-0">
                  {changes.map((change, idx) => (
                    <li key={idx}>{change}</li>
                  ))}
                </ul>
              )}

              {children && (
                <div className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-fd-muted-foreground first:mt-0 [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_li]:my-1 [&_p]:my-1.5 [&_ul]:my-1.5">
                  {children}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * Collapsible chronological release and update timeline following `agents/design-system.md`:
 * one 1px vertical hairline spine, a filled 5×5px square PCB via node on the latest entry,
 * hollow square nodes on earlier entries, and newest release open by default while older entries
 * sit collapsed as compact rows until clicked.
 *
 * @param props - Optional `items`, `defaultOpen`, `initialVisible`, `framed`, or `<ChangelogEntry>` children.
 * @returns The rendered collapsible changelog rail section.
 */
export function Changelog({
  title,
  items,
  defaultOpen = "latest",
  initialVisible,
  highlightLatest = true,
  framed = false,
  children,
  className,
  ...props
}: ChangelogProps) {
  const [expanded, setExpanded] = React.useState(false);

  const rawEntries: React.ReactElement<ChangelogEntryProps>[] = React.useMemo(() => {
    if (items && items.length > 0) {
      return items.map((item, index) => (
        <ChangelogEntry
          key={item.id ?? `${item.version ?? item.date}-${index}`}
          {...item}
        />
      ));
    }
    return React.Children.toArray(children).filter(
      (child): child is React.ReactElement<ChangelogEntryProps> =>
        React.isValidElement<ChangelogEntryProps>(child)
    );
  }, [items, children]);

  const hasExplicitLatest = rawEntries.some((el) => Boolean(el.props.latest));
  const entries = rawEntries.map((el, index) => {
    const isLatest = el.props.latest ?? (highlightLatest && !hasExplicitLatest && index === 0);
    const resolvedDefaultOpen =
      el.props.defaultOpen ??
      (defaultOpen === "all"
        ? true
        : defaultOpen === "none"
          ? false
          : isLatest || index === 0);
    return React.cloneElement(el, {
      latest: isLatest,
      defaultOpen: resolvedDefaultOpen,
    });
  });

  const cap =
    typeof initialVisible === "number" && initialVisible > 0
      ? initialVisible
      : entries.length;
  const visibleEntries = entries.slice(0, cap);
  const hiddenEntries = entries.slice(cap);
  const hasMore = hiddenEntries.length > 0;

  return (
    <section
      data-slot="changelog"
      className={cn(
        "my-6",
        framed && "rounded-lg bg-fd-card p-5 ring-1 ring-foreground/10 dark:ring-white/10",
        className
      )}
      {...props}
    >
      {title && (
        <h2 className="not-prose heading-serif mb-5 text-xl text-fd-foreground">
          {title}
        </h2>
      )}

      <div className="relative before:absolute before:bottom-3 before:left-[3.5px] before:top-3 before:w-px before:bg-fd-border">
        {visibleEntries}

        {hasMore && (
          <div
            inert={!expanded}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-[250ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
              expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="min-h-0 overflow-hidden pt-5">
              {hiddenEntries}
            </div>
          </div>
        )}
      </div>

      {hasMore && (
        <div className="not-prose mt-4 pl-7">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex h-8 cursor-pointer select-none items-center gap-1.5 rounded-sm border border-fd-border bg-fd-background px-3 font-mono text-xs font-medium text-fd-muted-foreground transition-colors duration-150 hover:border-border hover:bg-fd-muted/50 hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span>
              {expanded
                ? "Show fewer updates"
                : `Show older updates (${hiddenEntries.length})`}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              strokeWidth={1.5}
              className={cn(
                "size-3.5 transition-transform duration-[250ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
                expanded && "rotate-180"
              )}
            />
          </button>
        </div>
      )}
    </section>
  );
}
