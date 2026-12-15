"use client";

import { useState } from "react";
import { BookOpen, Check, ChevronDown } from "lucide-react";
import { useClickSound } from "@/hooks/use-click-sound";
import type {
  RoadmapItem,
  RoadmapStatus,
  WingSide,
} from "@/lib/roadmap/schema";
import {
  buildPhaseMap,
  countSkills,
  deriveEffectiveStatus,
} from "@/lib/roadmap/tree";

export interface TimelineBusProps {
  items: RoadmapItem[];
  allItems: RoadmapItem[];
  statusFilter?: "all" | RoadmapStatus;
  selectedId?: string | null;
  /** Hide the phase header pill on the spine when an external phase picker is active. */
  hidePhaseHeaders?: boolean;
  /** Force single-spine stacked layout when embedded inside a narrower column (e.g. homepage `max-w-3xl`). */
  compact?: boolean;
  collapsedPhases?: Record<string, boolean>;
  onTogglePhase?: (phase: string) => void;
  onSelectNode: (
    item: RoadmapItem,
    phase: string,
    ancestors: RoadmapItem[],
  ) => void;
}

function StatusMark({ status }: { status: RoadmapStatus }) {
  if (status === "completed") {
    return (
      <Check
        className="h-3.5 w-3.5 shrink-0 text-brand-green"
        aria-label="Done"
      />
    );
  }
  if (status === "in-progress") {
    return (
      <span
        className="h-2 w-2 shrink-0 rounded-full bg-brand-orange"
        aria-label="In Progress"
      />
    );
  }
  return (
    <span
      className="h-2 w-2 shrink-0 rounded-full border border-dashed border-muted-foreground/60"
      aria-label="Not Started"
    />
  );
}

function isDimmed(
  status: RoadmapStatus,
  filter: "all" | RoadmapStatus,
): boolean {
  return filter !== "all" && status !== filter;
}

function hasAttachments(item: RoadmapItem): boolean {
  return Boolean(
    item.markdown?.trim() ||
      item.description?.trim() ||
      item.href ||
      item.resources?.length,
  );
}

function LeafPill({
  node,
  phase,
  ancestors,
  statusFilter,
  selectedId,
  childCount,
  expanded,
  onToggleExpand,
  onSelectNode,
}: {
  node: RoadmapItem;
  phase: string;
  ancestors: RoadmapItem[];
  statusFilter: "all" | RoadmapStatus;
  selectedId?: string | null;
  childCount?: number;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onSelectNode: (
    item: RoadmapItem,
    phase: string,
    ancestors: RoadmapItem[],
  ) => void;
}) {
  const [playClick] = useClickSound();
  const dimmed = isDimmed(node.status, statusFilter);
  const isSelected = selectedId === node.id;
  const hasNoteOrLink = hasAttachments(node);
  const hasTreeToggle = Boolean(childCount && childCount > 0 && onToggleExpand);

  const surfaceClass = isSelected
    ? "border-brand-orange bg-brand-orange/10 font-medium text-foreground"
    : node.status === "completed"
      ? "border-line bg-background text-foreground hover:border-border hover:bg-muted/40"
      : node.status === "in-progress"
        ? "border-brand-orange/45 bg-brand-orange/[0.05] font-medium text-foreground hover:border-brand-orange/80"
        : "border-dashed border-line bg-transparent text-muted-foreground hover:border-border hover:text-foreground";

  if (!hasTreeToggle) {
    return (
      <button
        type="button"
        onClick={() => {
          playClick();
          onSelectNode(node, phase, ancestors);
        }}
        className={`group flex w-full items-center justify-between gap-2 rounded-sm border px-2.5 py-2 text-left text-xs leading-snug sm:text-[13px] transition-[border-color,background-color,opacity,transform] duration-150 focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring active:scale-[0.98] ${
          dimmed ? "opacity-30" : "opacity-100"
        } ${surfaceClass}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <StatusMark status={node.status} />
          <span>{node.title}</span>
        </span>
        {hasNoteOrLink && (
          <BookOpen
            className={`h-3 w-3 shrink-0 transition-colors ${
              isSelected
                ? "text-brand-orange"
                : "text-muted-foreground/50 group-hover:text-foreground"
            }`}
            aria-hidden="true"
          />
        )}
      </button>
    );
  }

  return (
    <div
      className={`group flex w-full items-center gap-1 rounded-sm border pr-1.5 transition-[border-color,background-color,opacity] duration-150 ${
        dimmed ? "opacity-30" : "opacity-100"
      } ${surfaceClass}`}
    >
      <button
        type="button"
        onClick={() => {
          playClick();
          onSelectNode(node, phase, ancestors);
        }}
        className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2.5 py-2 text-left text-xs leading-snug sm:text-[13px] focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <span className="flex min-w-0 items-center gap-2">
          <StatusMark status={node.status} />
          <span>{node.title}</span>
        </span>
        {hasNoteOrLink && (
          <BookOpen
            className={`h-3 w-3 shrink-0 transition-colors ${
              isSelected
                ? "text-brand-orange"
                : "text-muted-foreground/50 group-hover:text-foreground"
            }`}
            aria-hidden="true"
          />
        )}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          playClick();
          onToggleExpand?.();
        }}
        aria-expanded={expanded}
        aria-label={
          expanded
            ? `Collapse ${node.title} sub-items`
            : `Expand ${childCount} sub-items in ${node.title}`
        }
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xs border border-line/80 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <span>{childCount}</span>
        <ChevronDown
          className={`h-3 w-3 transition-transform duration-200 ${
            expanded ? "rotate-0" : "-rotate-90"
          }`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

function LeafTree({
  node,
  phase,
  ancestors,
  statusFilter,
  selectedId,
  onSelectNode,
}: {
  node: RoadmapItem;
  phase: string;
  ancestors: RoadmapItem[];
  statusFilter: "all" | RoadmapStatus;
  selectedId?: string | null;
  onSelectNode: (
    item: RoadmapItem,
    phase: string,
    ancestors: RoadmapItem[],
  ) => void;
}) {
  const hasChildren = Boolean(node.children?.length);
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="w-full min-w-0">
      <LeafPill
        node={node}
        phase={phase}
        ancestors={ancestors}
        statusFilter={statusFilter}
        selectedId={selectedId}
        childCount={node.children?.length}
        expanded={expanded}
        onToggleExpand={hasChildren ? () => setExpanded((v) => !v) : undefined}
        onSelectNode={onSelectNode}
      />

      {hasChildren && (
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            expanded
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="mt-1.5 ml-3 space-y-1.5 border-l border-dashed border-border pl-3">
              {node.children!.map((child) => (
                <div key={child.id} className="relative flex items-start">
                  <span
                    className="pointer-events-none absolute top-3.5 -left-3 w-3 border-t border-dashed border-border"
                    aria-hidden="true"
                  />
                  <LeafTree
                    node={child}
                    phase={phase}
                    ancestors={[...ancestors, node]}
                    statusFilter={statusFilter}
                    selectedId={selectedId}
                    onSelectNode={onSelectNode}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WingGroup({
  node,
  phase,
  ancestors,
  side,
  compact = false,
  statusFilter,
  selectedId,
  onSelectNode,
}: {
  node: RoadmapItem;
  phase: string;
  ancestors: RoadmapItem[];
  side: WingSide;
  compact?: boolean;
  statusFilter: "all" | RoadmapStatus;
  selectedId?: string | null;
  onSelectNode: (
    item: RoadmapItem,
    phase: string,
    ancestors: RoadmapItem[],
  ) => void;
}) {
  const [groupOpen, setGroupOpen] = useState(true);
  const [playClick] = useClickSound();

  const skills = node.children ?? [];
  const isStack = node.kind === "stack";
  const isSingleCard =
    node.kind === "card" || (!isStack && skills.length === 0);

  if (isSingleCard) {
    return (
      <div
        className={`flex w-full min-w-0 flex-col ${
          compact ? "" : "lg:max-w-[360px]"
        } ${
          compact ? "" : side === "left" ? "lg:items-end" : "lg:items-start"
        }`}
      >
        <LeafPill
          node={node}
          phase={phase}
          ancestors={ancestors}
          statusFilter={statusFilter}
          selectedId={selectedId}
          onSelectNode={onSelectNode}
        />
      </div>
    );
  }

  const groupCounts = countSkills(skills);
  const gridCols = isStack
    ? "grid-cols-1"
    : node.columns === 3
      ? "grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3"
      : node.columns === 1
        ? "grid-cols-1"
        : "grid-cols-1 sm:grid-cols-2";

  return (
    <div
      className={`flex w-full min-w-0 flex-col ${
        compact ? "" : isStack ? "lg:max-w-[360px]" : "lg:max-w-[440px]"
      } ${compact ? "" : side === "left" ? "lg:items-end" : "lg:items-start"}`}
    >
      <div className="w-full rounded-md border border-line bg-background">
        <button
          type="button"
          onClick={() => {
            playClick();
            setGroupOpen((v) => !v);
          }}
          aria-expanded={groupOpen}
          className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase transition-colors hover:bg-muted/40 hover:text-foreground focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring ${
            groupOpen ? "border-b border-line" : ""
          }`}
        >
          <span className="truncate">{node.title}</span>
          <span className="flex shrink-0 items-center gap-1.5 tabular-nums">
            <span className="text-[10px]">
              {groupCounts.done}/{groupCounts.total}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                groupOpen ? "rotate-0" : "-rotate-90"
              }`}
              aria-hidden="true"
            />
          </span>
        </button>
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            groupOpen
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={`grid gap-1.5 p-2.5 ${gridCols}`}>
              {skills.map((skill) => (
                <LeafTree
                  key={skill.id}
                  node={skill}
                  phase={phase}
                  ancestors={[...ancestors, node]}
                  statusFilter={statusFilter}
                  selectedId={selectedId}
                  onSelectNode={onSelectNode}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WingColumn({
  nodes,
  phase,
  ancestors,
  side,
  compact = false,
  statusFilter,
  selectedId,
  onSelectNode,
}: {
  nodes: RoadmapItem[];
  phase: string;
  ancestors: RoadmapItem[];
  side: WingSide;
  compact?: boolean;
  statusFilter: "all" | RoadmapStatus;
  selectedId?: string | null;
  onSelectNode: (
    item: RoadmapItem,
    phase: string,
    ancestors: RoadmapItem[],
  ) => void;
}) {
  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-3 ${
        compact ? "" : side === "left" ? "lg:items-end" : "lg:items-start"
      }`}
    >
      {nodes.map((node) => (
        <WingGroup
          key={node.id}
          node={node}
          phase={phase}
          ancestors={ancestors}
          side={side}
          compact={compact}
          statusFilter={statusFilter}
          selectedId={selectedId}
          onSelectNode={onSelectNode}
        />
      ))}
    </div>
  );
}

/**
 * Clean roadmap.sh-style vertical spine with dotted branch connectors and
 * always-visible grouped skill boxes. Clicking any node opens the right-side
 * note/resource drawer.
 */
export function TimelineBus({
  items,
  allItems,
  statusFilter = "all",
  selectedId,
  hidePhaseHeaders = false,
  compact = false,
  collapsedPhases = {},
  onTogglePhase,
  onSelectNode,
}: TimelineBusProps) {
  const [playClick] = useClickSound();

  if (items.length === 0) {
    return (
      <p className="py-12 text-center font-mono text-xs text-muted-foreground">
        No skills match this filter.
      </p>
    );
  }

  const phaseById = buildPhaseMap(allItems);

  const phaseSections: { phase: string; items: RoadmapItem[] }[] = [];
  for (const item of items) {
    const phase = phaseById[item.id] ?? "General";
    const last = phaseSections[phaseSections.length - 1];
    if (last && last.phase === phase) {
      last.items.push(item);
    } else {
      phaseSections.push({ phase, items: [item] });
    }
  }

  return (
    <section
      aria-label="Network engineering learning roadmap"
      className="relative w-full py-2"
    >
      <div className="relative mx-auto w-full max-w-7xl">
        {/* One continuous neutral hairline spine through the entire roadmap */}
        <div
          className={`pointer-events-none absolute top-4 bottom-6 left-1/2 hidden w-px -translate-x-1/2 bg-border ${
            compact ? "" : "lg:block"
          }`}
          aria-hidden="true"
        />

        <div className="space-y-8">
          {phaseSections.map((section, sectionIdx) => {
            const sectionCounts = countSkills(section.items);
            const isCollapsed = Boolean(collapsedPhases[section.phase]);

            return (
              <div
                key={section.phase}
                data-phase={section.phase}
                className={`scroll-mt-24 ${sectionIdx > 0 ? "pt-4" : ""}`}
              >
                {/* Collapsible Phase Tag directly on the continuous center spine */}
                {!hidePhaseHeaders && (
                  <div
                    className={`relative z-10 flex justify-center ${
                      isCollapsed ? "mb-0" : "mb-7"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        onTogglePhase?.(section.phase);
                      }}
                      aria-expanded={!isCollapsed}
                      className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-[border-color,background-color,transform] duration-150 hover:border-foreground/40 hover:bg-muted/40 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98]"
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-xs bg-brand-orange"
                        aria-hidden="true"
                      />
                      <span>{section.phase}</span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {sectionCounts.done}/{sectionCounts.total}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${
                          isCollapsed ? "-rotate-90" : "rotate-0"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )}

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.2,0,0,1)] ${
                    isCollapsed
                      ? "pointer-events-none grid-rows-[0fr] opacity-0"
                      : "grid-rows-[1fr] opacity-100"
                  }`}
                >
                  <div className="min-w-0 overflow-hidden">
                    <div className="space-y-8">
                  {section.items.map((item) => {
                    const globalIdx = allItems.findIndex(
                      (i) => i.id === item.id,
                    );
                    const children = item.children ?? [];
                    const effectiveStatus = deriveEffectiveStatus(item);
                    const isSelected = selectedId === item.id;

                    const hasExplicitSide = children.some((c) =>
                      Boolean(c.side),
                    );
                    const fallbackSide: WingSide =
                      globalIdx % 2 === 0 ? "right" : "left";
                    const leftNodes = hasExplicitSide
                      ? children.filter((c) => c.side === "left")
                      : fallbackSide === "left"
                        ? children
                        : [];
                    const rightNodes = hasExplicitSide
                      ? children.filter((c) => c.side !== "left")
                      : fallbackSide === "right"
                        ? children
                        : [];

                    return (
                      <div
                        key={item.id}
                        data-milestone-id={item.id}
                        className={`grid grid-cols-1 items-center gap-3 scroll-mt-24 ${
                          compact
                            ? ""
                            : "lg:grid-cols-[minmax(0,1fr)_240px_minmax(0,1fr)] lg:gap-0"
                        }`}
                      >
                        {/* Left Wing (Desktop) */}
                        <div
                          className={`hidden min-w-0 ${
                            compact ? "" : "lg:flex lg:items-center lg:justify-end"
                          }`}
                        >
                          {leftNodes.length > 0 && (
                            <>
                              <WingColumn
                                nodes={leftNodes}
                                phase={section.phase}
                                ancestors={[item]}
                                side="left"
                                statusFilter={statusFilter}
                                selectedId={selectedId}
                                onSelectNode={onSelectNode}
                              />
                              <span
                                className="w-8 shrink-0 border-t border-dashed border-border"
                                aria-hidden="true"
                              />
                            </>
                          )}
                        </div>

                        {/* Center Spine Topic Node */}
                        <div className="relative z-10 flex w-full flex-col items-center">
                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              onSelectNode(item, section.phase, []);
                            }}
                            className={`flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-center text-sm font-medium transition-[border-color,background-color,transform] duration-150 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] ${
                              compact ? "" : "lg:max-w-[240px]"
                            } ${
                              isSelected
                                ? "border-brand-orange bg-brand-orange/10 text-foreground"
                                : effectiveStatus === "completed"
                                  ? "border-border bg-background text-foreground hover:border-foreground/40 hover:bg-muted/40"
                                  : effectiveStatus === "in-progress"
                                    ? "border-brand-orange/60 bg-background text-foreground hover:border-brand-orange hover:bg-muted/40"
                                    : "border-dashed border-line bg-background text-muted-foreground hover:border-border hover:text-foreground"
                            }`}
                          >
                            <StatusMark status={effectiveStatus} />
                            <span className="leading-snug text-balance">
                              {item.title}
                            </span>
                          </button>

                          {/* Stacked wings (always in compact mode, or < lg on full page) */}
                          {children.length > 0 && (
                            <div
                              className={`mt-3 w-full space-y-3 border-l border-dashed border-border pl-3.5 ${
                                compact ? "" : "lg:hidden"
                              }`}
                            >
                              <WingColumn
                                nodes={children}
                                phase={section.phase}
                                ancestors={[item]}
                                side="right"
                                compact={compact}
                                statusFilter={statusFilter}
                                selectedId={selectedId}
                                onSelectNode={onSelectNode}
                              />
                            </div>
                          )}
                        </div>

                        {/* Right Wing (Desktop) */}
                        <div
                          className={`hidden min-w-0 ${
                            compact ? "" : "lg:flex lg:items-center lg:justify-start"
                          }`}
                        >
                          {rightNodes.length > 0 && (
                            <>
                              <span
                                className="w-8 shrink-0 border-t border-dashed border-border"
                                aria-hidden="true"
                              />
                              <WingColumn
                                nodes={rightNodes}
                                phase={section.phase}
                                ancestors={[item]}
                                side="right"
                                statusFilter={statusFilter}
                                selectedId={selectedId}
                                onSelectNode={onSelectNode}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
