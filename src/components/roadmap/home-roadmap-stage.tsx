"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useClickSound } from "@/hooks/use-click-sound";
import type {
  RoadmapDoc,
  RoadmapItem,
  RoadmapStatus,
} from "@/lib/roadmap/schema";
import { buildPhaseMap, countSkills, matchesStatus } from "@/lib/roadmap/tree";
import { ArcPicker, type ArcPickerOption } from "@/components/motion/arc-picker";
import { HandwrittenArrow } from "@/components/handwritten-note";
import { Panel, PanelHeader, PanelTitle } from "@/components/panel";
import { AboutMapModal } from "./about-map-modal";
import { MilestoneShareModal } from "./milestone-share-modal";
import { NodeDrawer, type SelectedNodeContext } from "./node-drawer";
import { TimelineBus } from "./timeline-bus";

type StatusFilter = "all" | RoadmapStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "completed", label: "Done" },
  { value: "in-progress", label: "In Progress" },
  { value: "queued", label: "Not Started" },
];

export function HomeRoadmapStage({ doc }: { doc: RoadmapDoc }) {
  const [playClick] = useClickSound();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedNode, setSelectedNode] = useState<SelectedNodeContext | null>(
    null,
  );
  const [aboutOpen, setAboutOpen] = useState(false);
  const [shareItem, setShareItem] = useState<RoadmapItem | null>(null);

  const phaseById = useMemo(() => buildPhaseMap(doc.items), [doc.items]);

  const phaseGroups = useMemo(() => {
    const groups: { phase: string; items: RoadmapItem[] }[] = [];
    for (const item of doc.items) {
      const phase = phaseById[item.id] ?? "General";
      const existing = groups.find((g) => g.phase === phase);
      if (existing) existing.items.push(item);
      else groups.push({ phase, items: [item] });
    }
    return groups;
  }, [doc.items, phaseById]);

  const phaseOptions: ArcPickerOption[] = useMemo(
    () =>
      phaseGroups.map((g) => {
        const counts = countSkills(g.items);
        return {
          value: g.phase,
          label: g.phase,
          meta: `${counts.done}/${counts.total}`,
        };
      }),
    [phaseGroups],
  );

  const [selectedPhase, setSelectedPhase] = useState<string>(
    () => phaseOptions[0]?.value ?? "Certifications",
  );

  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const prevHeightRef = useRef<number | null>(null);
  const heightAnimRef = useRef<Animation | null>(null);

  const captureHeight = () => {
    if (!outerRef.current) return;
    prevHeightRef.current = outerRef.current.getBoundingClientRect().height;
  };

  const selectFilter = (next: StatusFilter) => {
    if (next === filter) return;
    captureHeight();
    setFilter(next);
  };

  const selectPhase = (next: string) => {
    if (next === selectedPhase) return;
    captureHeight();
    setSelectedPhase(next);
  };

  useLayoutEffect(() => {
    const from = prevHeightRef.current;
    prevHeightRef.current = null;
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (from === null || !outer || !inner) return;

    heightAnimRef.current?.cancel();
    const to = inner.offsetHeight;
    if (
      Math.abs(from - to) < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      outer.style.overflow = "";
      return;
    }

    outer.style.overflow = "hidden";
    const anim = outer.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
    heightAnimRef.current = anim;
    const cleanup = () => {
      if (heightAnimRef.current === anim) {
        outer.style.overflow = "";
        heightAnimRef.current = null;
      }
    };
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }, [selectedPhase, filter]);

  const activeGroup =
    phaseGroups.find((g) => g.phase === selectedPhase) ?? phaseGroups[0];
  const visibleItems = useMemo(() => {
    const items = activeGroup?.items ?? [];
    return filter === "all"
      ? items
      : items.filter((i) => matchesStatus(i, filter));
  }, [activeGroup, filter]);

  const { total, done, inProgress } = countSkills(doc.items);

  return (
    <Panel id="roadmap" className="relative [overflow-anchor:none]">
      {/* Right-gutter handwritten margin note pointing into the tracker (desktop) */}
      <button
        type="button"
        onClick={() => {
          playClick();
          setAboutOpen(true);
        }}
        className="group absolute top-3 left-full ml-3 z-20 hidden w-28 cursor-pointer flex-col items-start text-left transition-colors lg:flex"
      >
        <span className="rotate-2 font-handwritten text-xl/tight text-muted-foreground transition-colors group-hover:text-foreground">
          why this tracker
        </span>
        <HandwrittenArrow className="mt-0.5 ml-1 size-7 rotate-[25deg] text-muted-foreground transition-colors group-hover:text-brand-orange" />
      </button>

      <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <PanelTitle className="text-xl">Roadmap</PanelTitle>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {done}/{total} done
            {inProgress > 0 ? ` · ${inProgress} active` : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter by skill status"
            className="inline-flex max-w-full items-center overflow-x-auto rounded-md border border-line bg-background p-0.5 font-mono text-xs"
          >
            {FILTERS.map((f) => {
              const isSelected = filter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => {
                    playClick();
                    selectFilter(f.value);
                  }}
                  aria-pressed={isSelected}
                  className={`relative shrink-0 cursor-pointer rounded-sm px-2.5 py-1 font-medium whitespace-nowrap transition-[color,transform] duration-150 active:scale-[0.97] ${
                    isSelected
                      ? "text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="home-roadmap-filter-pill"
                      transition={{
                        type: "spring",
                        duration: 0.3,
                        bounce: 0,
                      }}
                      className="absolute inset-0 rounded-sm bg-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playClick();
              setAboutOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-background px-2.5 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-brand-orange/60 hover:bg-muted/40 hover:text-foreground active:scale-[0.98] lg:hidden"
          >
            <span className="h-1.5 w-1.5 rounded-xs bg-brand-orange" />
            <span>Why?</span>
          </button>
        </div>
      </PanelHeader>

      {/* Rotating ArcPicker dial at top + adaptive phase graph below */}
      <div
        className={`bg-dot-pattern relative overflow-x-clip pt-0 pb-6 transition-[min-height] duration-200 ease-out ${
          selectedNode ? "min-h-[460px]" : "min-h-0"
        }`}
      >
        {phaseOptions.length > 0 && (
          <div className="mb-4 w-full">
            <ArcPicker
              options={phaseOptions}
              value={selectedPhase}
              onValueChange={(nextPhase) => {
                playClick();
                selectPhase(nextPhase);
              }}
              aria-label="Roadmap section"
              fitCorners
            />
          </div>
        )}

        <div ref={outerRef} className="px-3 sm:px-5">
          <div ref={innerRef}>
            <AnimatePresence initial={false}>
              <motion.div
                key={activeGroup?.phase ?? selectedPhase}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              >
                <TimelineBus
                  items={visibleItems}
                  allItems={doc.items}
                  statusFilter={filter}
                  selectedId={selectedNode?.item.id ?? null}
                  hidePhaseHeaders
                  compact
                  onSelectNode={(item, phase, ancestors) =>
                    setSelectedNode({ item, phase, ancestors })
                  }
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <NodeDrawer
          selected={selectedNode}
          onClose={() => setSelectedNode(null)}
          onSelectNode={(item, phase, ancestors) => {
            playClick();
            setSelectedNode({ item, phase, ancestors });
          }}
          onJumpToPhase={(phase) => {
            playClick();
            setSelectedNode(null);
            selectPhase(phase);
          }}
          onShareItem={(item) => {
            playClick();
            setShareItem(item);
          }}
        />
      </div>

      <Link
        href="/roadmap"
        className="screen-line-top diagonal-stripes group flex w-full items-center justify-center py-3.5 transition-all duration-200 hover:brightness-125"
      >
        <span className="flex items-center gap-2 rounded-md border border-line bg-background/90 px-3 py-1.5 font-mono text-xs text-muted-foreground shadow-xs backdrop-blur-xs transition-all duration-200 group-hover:border-border group-hover:bg-background group-hover:text-foreground group-hover:shadow-sm">
          <span>full roadmap</span>
          <span className="text-muted-foreground/40 transition-transform group-hover:translate-x-0.5">
            →
          </span>
          <span className="font-semibold text-foreground">/roadmap</span>
        </span>
      </Link>

      <AboutMapModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {shareItem && (
        <MilestoneShareModal
          trackId={doc.id}
          item={shareItem}
          onClose={() => setShareItem(null)}
        />
      )}
    </Panel>
  );
}
