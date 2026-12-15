"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useClickSound } from "@/hooks/use-click-sound";
import type { GitHubActivitySeries } from "@/lib/roadmap/github";
import type {
  RoadmapDoc,
  RoadmapItem,
  RoadmapStatus,
} from "@/lib/roadmap/schema";
import { buildPhaseMap, countSkills, matchesStatus } from "@/lib/roadmap/tree";
import ActivityTerrain from "@/components/kokonutui/activity-terrain";
import TopoBackground from "@/components/kokonutui/topo-background";
import { HandwrittenArrow } from "@/components/handwritten-note";
import { ArcPicker, type ArcPickerOption } from "@/components/motion/arc-picker";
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

export function JourneyStage({
  doc,
  activity,
}: {
  doc: RoadmapDoc;
  activity?: GitHubActivitySeries;
}) {
  const [playClick] = useClickSound();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedNode, setSelectedNode] = useState<SelectedNodeContext | null>(
    null,
  );
  const [aboutOpen, setAboutOpen] = useState(false);
  const [shareItem, setShareItem] = useState<RoadmapItem | null>(null);

  const phaseById = useMemo(() => buildPhaseMap(doc.items), [doc.items]);

  const phaseOptions: ArcPickerOption[] = useMemo(() => {
    const groups: { phase: string; items: RoadmapItem[] }[] = [];
    for (const item of doc.items) {
      const phase = phaseById[item.id] ?? "General";
      const existing = groups.find((g) => g.phase === phase);
      if (existing) existing.items.push(item);
      else groups.push({ phase, items: [item] });
    }
    return groups.map((g) => {
      const counts = countSkills(g.items);
      return {
        value: g.phase,
        label: g.phase,
        meta: `${counts.done}/${counts.total}`,
      };
    });
  }, [doc.items, phaseById]);

  const [selectedPhase, setSelectedPhase] = useState<string>(
    () => phaseOptions[0]?.value ?? "Certifications",
  );

  const { total, done, inProgress } = countSkills(doc.items);
  const queued = Math.max(0, total - done - inProgress);
  const donePct = total > 0 ? (done / total) * 100 : 0;
  const activePct = total > 0 ? (inProgress / total) * 100 : 0;
  const queuedPct = total > 0 ? (queued / total) * 100 : 0;

  const phaseItems = useMemo(
    () => doc.items.filter((i) => phaseById[i.id] === selectedPhase),
    [doc.items, phaseById, selectedPhase],
  );
  const visibleItems =
    filter === "all"
      ? phaseItems
      : phaseItems.filter((i) => matchesStatus(i, filter));

  return (
    <div className="flex w-full max-w-full min-w-0 flex-1 flex-col">
      <div className="relative w-full">
        {/* Right-gutter handwritten margin note pointing into the header (wide screens) */}
        <button
          type="button"
          onClick={() => {
            playClick();
            setAboutOpen(true);
          }}
          className="group absolute top-7 left-full ml-3 z-20 hidden w-32 cursor-pointer flex-col items-start text-left transition-colors 2xl:flex"
        >
          <span className="rotate-2 font-handwritten text-xl/tight text-muted-foreground transition-colors group-hover:text-foreground">
            why I built this page
          </span>
          <HandwrittenArrow className="mt-0.5 ml-1 size-7 rotate-[25deg] text-muted-foreground transition-colors group-hover:text-brand-orange" />
        </button>

        <TopoBackground
          className="screen-line-bottom min-h-0 w-full min-w-0 items-stretch justify-start bg-background px-4 py-5 sm:px-6 sm:py-6"
          backdropClassName="opacity-45 blur-[1.2px]"
          interval={0.14}
          speed={0.4}
          interactive
          labels={false}
        >
        <header className="relative z-10 w-full min-w-0">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          {/* Left: Title, Progress, and Filter Controls */}
          <div className="flex min-w-0 flex-col items-center space-y-2.5 text-center md:col-span-6 md:items-start md:text-left lg:col-span-5">
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              {doc.title}
            </h1>
            {doc.description && (
              <p className="max-w-xl text-sm text-muted-foreground text-pretty sm:text-base">
                {doc.description}
              </p>
            )}

            <div className="flex w-full max-w-md flex-col gap-2 pt-1">
              <div className="flex items-baseline justify-between gap-3 font-mono text-xs tabular-nums">
                <span className="text-muted-foreground">
                  <span className="font-semibold text-foreground">{done}</span>
                  /{total} skills done
                </span>
                <span className="font-semibold text-foreground">
                  {Math.round(donePct)}%
                </span>
              </div>

              <div
                className="flex h-2.5 w-full items-center gap-0.5 rounded-sm border border-line bg-background p-[2px]"
                role="progressbar"
                aria-valuenow={Math.round(donePct)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall skill progress"
              >
                {donePct > 0 && (
                  <motion.button
                    type="button"
                    title={`${done} done (${Math.round(donePct)}%)`}
                    aria-label={`Filter by done (${done} skills)`}
                    onClick={() => {
                      playClick();
                      setFilter((prev) =>
                        prev === "completed" ? "all" : "completed",
                      );
                    }}
                    className={`h-full min-w-[6px] cursor-pointer rounded-xs bg-brand-green transition-opacity duration-150 hover:brightness-110 ${
                      filter !== "all" && filter !== "completed"
                        ? "opacity-30"
                        : "opacity-100"
                    }`}
                    initial={false}
                    animate={{ width: `${donePct}%` }}
                    transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
                  />
                )}
                {activePct > 0 && (
                  <motion.button
                    type="button"
                    title={`${inProgress} in progress (${Math.round(activePct)}%)`}
                    aria-label={`Filter by in progress (${inProgress} skills)`}
                    onClick={() => {
                      playClick();
                      setFilter((prev) =>
                        prev === "in-progress" ? "all" : "in-progress",
                      );
                    }}
                    className={`h-full min-w-[6px] cursor-pointer rounded-xs bg-brand-orange transition-opacity duration-150 hover:brightness-110 ${
                      filter !== "all" && filter !== "in-progress"
                        ? "opacity-30"
                        : "opacity-100"
                    }`}
                    initial={false}
                    animate={{ width: `${activePct}%` }}
                    transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
                  />
                )}
                {queuedPct > 0 && (
                  <motion.button
                    type="button"
                    title={`${queued} not started (${Math.round(queuedPct)}%)`}
                    aria-label={`Filter by not started (${queued} skills)`}
                    onClick={() => {
                      playClick();
                      setFilter((prev) =>
                        prev === "queued" ? "all" : "queued",
                      );
                    }}
                    className={`h-full min-w-[6px] flex-1 cursor-pointer rounded-xs bg-muted transition-opacity duration-150 hover:bg-muted-foreground/30 ${
                      filter !== "all" && filter !== "queued"
                        ? "opacity-30"
                        : "opacity-100"
                    }`}
                    initial={false}
                    animate={{ width: `${queuedPct}%` }}
                    transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground tabular-nums lg:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-brand-green" />
                  {done} done
                </span>
                {inProgress > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-xs bg-brand-orange" />
                    {inProgress} in progress
                  </span>
                )}
                {queued > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-xs bg-muted" />
                    {queued} remaining
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 lg:justify-start">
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
                        setFilter(f.value);
                      }}
                      aria-pressed={isSelected}
                      className={`relative shrink-0 rounded-sm px-3 py-1 font-medium whitespace-nowrap transition-[color,transform] duration-150 active:scale-[0.97] ${
                        isSelected
                          ? "text-background"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="roadmap-filter-pill"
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

              <div className="relative inline-flex items-center gap-1.5 2xl:hidden">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setAboutOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line bg-background px-3 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:border-brand-orange/60 hover:bg-muted/40 hover:text-foreground active:scale-[0.98]"
                >
                  <span className="h-1.5 w-1.5 rounded-xs bg-brand-orange" />
                  <span>Why this page?</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Compact 3D Activity Terrain (desktop/tablet only so mobile stays above the fold) */}
          <div className="hidden min-w-0 md:col-span-6 md:block lg:col-span-7">
            <ActivityTerrain
              title="GitHub Activity"
              data={activity?.data}
              endDate={activity?.endDate}
              defaultFlat={false}
              terrainOnly
            />
          </div>
          </div>
        </header>
      </TopoBackground>
      </div>

      {/* Signature hatched divider with coloured wire tips */}
      <div className="stripe-divider screen-line-bottom h-8 w-full" aria-hidden="true" />

      {/* Precision Curved Compass Dial (bottom arc flush under the divider) + active phase roadmap graph */}
      <div className="bg-dot-pattern relative min-h-[540px] flex-1 overflow-x-clip pt-0 pb-8">
        {phaseOptions.length > 0 && (
          <div className="mb-2 w-full">
            <ArcPicker
              options={phaseOptions}
              value={selectedPhase}
              onValueChange={(nextPhase) => {
                playClick();
                setSelectedPhase(nextPhase);
              }}
              aria-label="Roadmap section"
              fitCorners
            />
          </div>
        )}

        <div className="px-3 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedPhase}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
          >
            <TimelineBus
              items={visibleItems}
              allItems={doc.items}
              statusFilter={filter}
              selectedId={selectedNode?.item.id ?? null}
              hidePhaseHeaders
              onSelectNode={(item, phase, ancestors) =>
                setSelectedNode({ item, phase, ancestors })
              }
            />
          </motion.div>
        </AnimatePresence>
        </div>

        {/* Right-side slide-over drawer scoped to the graph section */}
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
            setSelectedPhase(phase);
          }}
          onShareItem={(item) => {
            playClick();
            setShareItem(item);
          }}
        />
      </div>

      <AboutMapModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {shareItem && (
        <MilestoneShareModal
          trackId={doc.id}
          item={shareItem}
          onClose={() => setShareItem(null)}
        />
      )}
    </div>
  );
}
