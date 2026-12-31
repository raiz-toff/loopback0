"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  FileText,
  FlaskConical,
  Play,
  Share2,
  X,
} from "lucide-react";
import type {
  ResourceType,
  RoadmapItem,
  RoadmapResource,
  RoadmapStatus,
} from "@/lib/roadmap/schema";
import { deriveEffectiveStatus } from "@/lib/roadmap/tree";
import { MiniMarkdown } from "./mini-markdown";

export interface SelectedNodeContext {
  item: RoadmapItem;
  phase: string;
  ancestors: RoadmapItem[];
}

interface NodeDrawerProps {
  selected: SelectedNodeContext | null;
  onClose: () => void;
  onSelectNode: (
    item: RoadmapItem,
    phase: string,
    ancestors: RoadmapItem[],
  ) => void;
  onJumpToPhase: (phase: string) => void;
  onShareItem?: (item: RoadmapItem) => void;
}

const STATUS_LABEL: Record<RoadmapStatus, string> = {
  completed: "Done",
  "in-progress": "In Progress",
  queued: "Not Started",
};

function statusBadgeClass(status: RoadmapStatus): string {
  if (status === "completed") {
    return "border-brand-green/40 bg-brand-green/10 text-brand-green";
  }
  if (status === "in-progress") {
    return "border-brand-orange/45 bg-brand-orange/10 text-brand-orange";
  }
  return "border-dashed border-border bg-transparent text-muted-foreground";
}

function inferResourceType(href: string): ResourceType {
  if (href.startsWith("/docs/ccna-labs") || href.startsWith("/docs/labs")) {
    return "lab";
  }
  if (href.startsWith("/blog")) return "blog";
  if (href.includes("credly.com") || href.includes("coursera.org")) {
    return "badge";
  }
  return "doc";
}

const RESOURCE_BADGE: Record<ResourceType, { label: string; className: string }> = {
  lab: {
    label: "Lab",
    className: "border-border bg-muted text-foreground",
  },
  blog: {
    label: "Blog",
    className: "border-brand-orange/45 bg-brand-orange/10 text-brand-orange",
  },
  badge: {
    label: "Badge",
    className: "border-brand-green/40 bg-brand-green/10 text-brand-green",
  },
  doc: {
    label: "Doc",
    className: "border-border bg-muted text-foreground",
  },
  video: {
    label: "Video",
    className: "border-border bg-muted text-foreground",
  },
};

function resolveThumbnail(res: RoadmapResource): string | null {
  if (res.image?.trim()) return res.image.trim();
  const cleanHref = res.href.split(/[?#]/)[0];
  const lower = cleanHref.toLowerCase();

  if (lower.includes("intervlan-routing")) return "/img/lab-log/intervlan-routing.webp";
  if (lower.includes("access-vlan") || lower.includes("vlan-trunk")) {
    return "/img/lab-log/access-vlan.png";
  }
  if (lower.includes("router-on-a-stick") || lower.includes("office-setup")) {
    return "/img/lab-log/office-setup-topology.webp";
  }
  if (lower.includes("campus-network")) return "/img/lab-log/office-setup.jpg";
  if (lower.includes("multi-vendor")) return "/img/lab-log/multi-vendor.jpg";
  if (lower.includes("windows-powershell")) return "/img/lab-log/remoting.jpg";
  if (lower.includes("my-homelab")) return "/img/lab-log/cml.jpg";
  if (lower.includes("/docs/projects/marrow") || lower.includes("marrowdiagram.vercel.app")) {
    return "/img/marrow/wordmark-dark.svg";
  }
  if (lower.includes("/docs/projects/milewage")) return "/img/milewage/lockup-reverse.svg";

  // Automatically pull your site's live OG card for any blog post or docs/lab page
  if (cleanHref.startsWith("/blog/")) {
    const slug = cleanHref.slice("/blog/".length).replace(/\/$/, "");
    if (slug) return `/og/blog/${slug}`;
  }
  if (cleanHref.startsWith("/docs/")) {
    const slug = cleanHref.slice("/docs/".length).replace(/\/$/, "");
    if (slug) return `/og/docs/${slug}/image.png`;
  }
  return null;
}

function formatHrefSubtitle(href: string): string {
  if (href.startsWith("http")) {
    try {
      return new URL(href).hostname.replace(/^www\./, "");
    } catch {
      return href;
    }
  }
  return href;
}

function ResourceFallbackIcon({ type }: { type: ResourceType }) {
  if (type === "lab") return <FlaskConical className="h-5 w-5 text-muted-foreground" />;
  if (type === "badge") return <Award className="h-5 w-5 text-brand-green" />;
  if (type === "blog") return <BookOpen className="h-5 w-5 text-brand-orange" />;
  if (type === "video") return <Play className="h-5 w-5 text-muted-foreground" />;
  return <FileText className="h-5 w-5 text-muted-foreground" />;
}

function collectResources(item: RoadmapItem): RoadmapResource[] {
  const list: RoadmapResource[] = [];
  const seen = new Set<string>();

  if (item.resources?.length) {
    for (const r of item.resources) {
      if (!seen.has(r.href)) {
        seen.add(r.href);
        list.push(r);
      }
    }
  }

  if (item.href && !seen.has(item.href)) {
    seen.add(item.href);
    const type = inferResourceType(item.href);
    const defaultLabel =
      type === "lab"
        ? `Lab Guide: ${item.title}`
        : type === "blog"
          ? `Blog Post: ${item.title}`
          : type === "badge"
            ? `Verify Credential: ${item.title}`
            : `Read More: ${item.title}`;
    list.push({
      title: defaultLabel,
      href: item.href,
      type,
      image: item.image,
    });
  }

  return list;
}

function flattenChildren(items?: RoadmapItem[]): RoadmapItem[] {
  if (!items?.length) return [];
  const out: RoadmapItem[] = [];
  for (const child of items) {
    if (
      (child.kind === "group" || child.kind === "stack") &&
      child.children?.length
    ) {
      out.push(...child.children);
    } else {
      out.push(child);
    }
  }
  return out;
}

function SmallStatusDot({ status }: { status: RoadmapStatus }) {
  if (status === "completed") {
    return <Check className="h-3.5 w-3.5 shrink-0 text-brand-green" />;
  }
  if (status === "in-progress") {
    return <span className="h-2 w-2 shrink-0 rounded-full bg-brand-orange" />;
  }
  return (
    <span className="h-2 w-2 shrink-0 rounded-full border border-dashed border-muted-foreground/60" />
  );
}

/**
 * Right-side slide-over drawer (roadmap.sh style) for viewing written notes,
 * attached labs/blogs/badges, and sub-topics without cluttering the roadmap canvas.
 */
export function NodeDrawer({
  selected,
  onClose,
  onSelectNode,
  onJumpToPhase,
  onShareItem,
}: NodeDrawerProps) {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, onClose]);

  const item = selected?.item ?? null;
  const effectiveStatus = item ? deriveEffectiveStatus(item) : "queued";
  const resources = item ? collectResources(item) : [];
  const childTopics = item ? flattenChildren(item.children) : [];

  return (
    <AnimatePresence>
      {selected && item && (
        <div
          className="absolute inset-0 z-30 flex justify-end overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
        >
          {/* Dimmed backdrop scoped to the graph section */}
          <motion.button
            type="button"
            aria-label="Close sidebar"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-[1.5px]"
          />

          {/* Slide-over panel docked inside the graph section */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-background sm:max-w-lg"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`inline-flex shrink-0 items-center rounded-sm border px-2 py-0.5 font-mono text-xs leading-none ${statusBadgeClass(effectiveStatus)}`}
                >
                  {STATUS_LABEL[effectiveStatus]}
                </span>
                {item.date && (
                  <span className="inline-flex items-center gap-1 truncate font-mono text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3 shrink-0" />
                    {item.date}
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {onShareItem && (
                  <button
                    type="button"
                    onClick={() => onShareItem(item)}
                    aria-label={`Share ${item.title}`}
                    title="Share milestone card"
                    className="inline-flex items-center gap-1.5 rounded-sm border border-line px-2.5 py-1 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="rounded-sm p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Interactive Breadcrumb + Title */}
              <div className="space-y-1.5">
                <nav
                  aria-label="Topic breadcrumb"
                  className="flex flex-wrap items-center gap-1 font-mono text-xs text-muted-foreground"
                >
                  <button
                    type="button"
                    onClick={() => onJumpToPhase(selected.phase)}
                    className="text-brand-orange underline-offset-4 transition-colors hover:underline"
                    title={`Jump to ${selected.phase} section`}
                  >
                    {selected.phase}
                  </button>
                  {selected.ancestors.map((ancestor, idx) => (
                    <span
                      key={ancestor.id}
                      className="inline-flex items-center gap-1"
                    >
                      <ChevronRight className="h-3 w-3 shrink-0" />
                      <button
                        type="button"
                        onClick={() =>
                          onSelectNode(
                            ancestor,
                            selected.phase,
                            selected.ancestors.slice(0, idx),
                          )
                        }
                        className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
                      >
                        {ancestor.title}
                      </button>
                    </span>
                  ))}
                </nav>
                <h2 className="text-2xl font-medium tracking-tight text-foreground">
                  {item.title}
                </h2>
              </div>

              {/* Written Notes */}
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  Notes
                </div>
                {item.markdown?.trim() ? (
                  <div className="rounded-md border border-line bg-background p-4 text-sm leading-relaxed">
                    <MiniMarkdown content={item.markdown} />
                  </div>
                ) : item.description?.trim() ? (
                  <p className="rounded-md border border-line bg-background p-4 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                ) : (
                  <p className="rounded-md border border-dashed border-line px-4 py-3 text-sm text-muted-foreground">
                    No written notes for this topic yet. Add a{" "}
                    <code className="rounded-xs bg-muted px-1 py-0.5 font-mono text-xs">
                      markdown
                    </code>{" "}
                    field in{" "}
                    <code className="rounded-xs bg-muted px-1 py-0.5 font-mono text-xs">
                      roadmap.json
                    </code>{" "}
                    to document your takeaways.
                  </p>
                )}
              </div>

              {/* Attached Labs, Blogs & Badges */}
              {resources.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                    <BookOpen className="h-3.5 w-3.5 text-brand-orange" />
                    <span>Attached Labs, Blogs &amp; Links</span>
                  </div>
                  <div className="space-y-2.5">
                    {resources.map((res) => {
                      const type = res.type ?? inferResourceType(res.href);
                      const badge = RESOURCE_BADGE[type];
                      const isExternal = res.href.startsWith("http");
                      const thumb = resolveThumbnail(res);
                      const showImg = Boolean(thumb && !failedThumbs[thumb]);
                      const isSvgLogo = Boolean(thumb?.endsWith(".svg"));

                      return (
                        <Link
                          key={res.href}
                          href={res.href}
                          target={isExternal ? "_blank" : undefined}
                          rel={isExternal ? "noopener noreferrer" : undefined}
                          className="group flex overflow-hidden rounded-md border border-line bg-background transition-colors hover:border-border hover:bg-muted/40"
                        >
                          {/* Thumbnail preview */}
                          <div className="relative flex w-28 shrink-0 items-center justify-center overflow-hidden border-r border-line bg-muted/30 sm:w-32">
                            {showImg && thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={res.title}
                                loading="lazy"
                                onError={() =>
                                  setFailedThumbs((prev) => ({
                                    ...prev,
                                    [thumb]: true,
                                  }))
                                }
                                className={
                                  isSvgLogo
                                    ? "h-full w-full object-contain p-3 transition-transform duration-200 group-hover:scale-[1.03]"
                                    : "h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                }
                              />
                            ) : (
                              <div className="flex h-full min-h-[76px] w-full items-center justify-center">
                                <ResourceFallbackIcon type={type} />
                              </div>
                            )}
                          </div>

                          {/* Card body */}
                          <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 px-3.5 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`shrink-0 rounded-xs border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
                            </div>

                            <div className="text-sm font-medium leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
                              {res.title}
                            </div>

                            <div className="truncate font-mono text-[11px] text-muted-foreground">
                              {res.description ?? formatHrefSubtitle(res.href)}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Child Topics (when clicking a center spine node) */}
              {childTopics.length > 0 && (
                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                    Topics Inside ({childTopics.length})
                  </div>
                  <div className="divide-y divide-line overflow-hidden rounded-md border border-line bg-background">
                    {childTopics.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() =>
                          onSelectNode(child, selected.phase, [
                            ...selected.ancestors,
                            item,
                          ])
                        }
                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/40"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <SmallStatusDot status={child.status} />
                          <span className="truncate text-foreground">
                            {child.title}
                          </span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
