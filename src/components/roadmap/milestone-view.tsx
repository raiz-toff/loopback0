"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
} from "lucide-react";
import { RadialAxis } from "@/components/charts/radial-axis";
import { RadialCenter } from "@/components/charts/radial-center";
import { RadialChart, type RadialSeries } from "@/components/charts/radial-chart";
import { RadialDotBar } from "@/components/charts/radial-dot-bar";
import { RadialScrubber } from "@/components/charts/radial-scrubber";
import { useClickSound } from "@/hooks/use-click-sound";
import type { RoadmapItem, RoadmapStatus } from "@/lib/roadmap/schema";
import { countSkills, deriveEffectiveStatus } from "@/lib/roadmap/tree";
import { MiniMarkdown } from "./mini-markdown";

interface MilestoneViewProps {
  trackId: string;
  trackTitle: string;
  phase: string;
  parentTitle?: string;
  item: RoadmapItem;
  prevTopic?: { id: string; title: string } | null;
  nextTopic?: { id: string; title: string } | null;
  overall: { total: number; done: number; inProgress: number };
}

const EASE_OUT: [number, number, number, number] = [0.2, 0, 0, 1];

const STATUS_LABEL: Record<RoadmapStatus, string> = {
  completed: "Done",
  "in-progress": "In progress",
  queued: "Not started",
};

function getLinkActionLabel(href: string): string {
  const lower = href.toLowerCase();
  if (lower.includes("credly.com")) return "View badge";
  if (lower.includes("coursera.org")) return "View certificate";
  if (lower.includes("canadorecollege.ca") || lower.includes("/programs/")) {
    return "View program";
  }
  if (lower.startsWith("/docs/ccna-labs") || lower.startsWith("/docs/labs")) {
    return "Read lab";
  }
  if (lower.startsWith("/docs/projects")) return "View project";
  if (lower.startsWith("/blog")) return "Read post";
  if (lower.startsWith("http")) return "Open link";
  return "View details";
}

function statusPillClass(status: RoadmapStatus): string {
  if (status === "completed") {
    return "border-led-green/40 bg-led-green/10 text-led-green";
  }
  if (status === "in-progress") {
    return "border-led-amber/45 bg-led-amber/10 text-led-amber";
  }
  return "border-dashed border-border bg-transparent text-muted-foreground";
}

function SkillDot({ status }: { status: RoadmapStatus }) {
  if (status === "completed") {
    return (
      <span
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-led-green/15 text-led-green"
        aria-label="Done"
      >
        <Check className="h-3 w-3" />
      </span>
    );
  }
  if (status === "in-progress") {
    return (
      <span
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-led-amber/15"
        aria-label="In progress"
      >
        <span className="h-2 w-2 rounded-full bg-led-amber" />
      </span>
    );
  }
  return (
    <span
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-border"
      aria-label="Not started"
    />
  );
}

function flattenLeafSkills(items?: RoadmapItem[]): RoadmapItem[] {
  if (!items?.length) return [];
  const out: RoadmapItem[] = [];
  for (const item of items) {
    if (
      (item.kind === "group" || item.kind === "stack") &&
      item.children?.length
    ) {
      out.push(...flattenLeafSkills(item.children));
    } else {
      out.push(item);
      if (item.children?.length) {
        out.push(...flattenLeafSkills(item.children));
      }
    }
  }
  return out;
}

const RADIAL_SERIES: RadialSeries[] = [
  { dataKey: "done", label: "Done", color: "var(--led-green)", rampFrom: 0.45 },
  {
    dataKey: "active",
    label: "In progress",
    color: "var(--led-amber)",
    rampFrom: 0.55,
  },
  {
    dataKey: "queued",
    label: "Queued",
    color: "var(--muted-foreground)",
    opacity: 0.28,
  },
];

/**
 * Expands the milestone's skills across 36 angular bins so the Bklit RadialDotBar
 * forms a rich, kinetic dot-matrix instrument you can scrub smoothly around 360°.
 */
function buildRadialBins(skills: RoadmapItem[]) {
  const source =
    skills.length > 0
      ? skills
      : [{ id: "single", title: "Milestone", status: "in-progress" as const }];
  const totalBins = Math.max(24, Math.min(48, source.length * 4));
  const bins: Record<string, unknown>[] = [];

  for (let i = 0; i < totalBins; i++) {
    const skillIdx = Math.floor((i / totalBins) * source.length);
    const skill = source[skillIdx];
    // Gentle harmonic height profile per skill sector so the dot field feels alive
    const localPhase = ((i / totalBins) * source.length) % 1;
    const wave = 0.72 + 0.28 * Math.sin(localPhase * Math.PI);
    const mag = Math.round(wave * 10);

    bins.push({
      slot: skill.title,
      skillId: skill.id,
      status: skill.status,
      done: skill.status === "completed" ? mag : 0,
      active: skill.status === "in-progress" ? Math.max(5, Math.round(mag * 0.85)) : 0,
      queued: skill.status === "queued" ? Math.max(3, Math.round(mag * 0.45)) : 0,
    });
  }

  return bins;
}

export function MilestoneView({
  trackId,
  trackTitle,
  phase,
  parentTitle,
  item,
  prevTopic,
  nextTopic,
  overall,
}: MilestoneViewProps) {
  const [playClick] = useClickSound();
  const { resolvedTheme } = useTheme();
  const [copied, setCopied] = useState(false);

  const effectiveStatus = deriveEffectiveStatus(item);
  const subCounts = countSkills(item.children);
  const hasSubSkills = subCounts.total > 0;
  const subPct = hasSubSkills
    ? Math.round((subCounts.done / subCounts.total) * 100)
    : effectiveStatus === "completed"
      ? 100
      : effectiveStatus === "in-progress"
        ? 50
        : 0;

  const allLeaves = useMemo(
    () => flattenLeafSkills(item.children),
    [item.children],
  );
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    () =>
      allLeaves.find((s) => Boolean(s.markdown?.trim() || s.href))?.id ??
      allLeaves[0]?.id ??
      null,
  );
  const selectedSkill =
    allLeaves.find((s) => s.id === selectedSkillId) ?? null;

  const radialData = useMemo(() => buildRadialBins(allLeaves), [allLeaves]);

  const overallPct =
    overall.total > 0 ? Math.round((overall.done / overall.total) * 100) : 0;

  const theme = resolvedTheme === "dark" ? "dark" : "light";
  const cardUrl = `/api/roadmap/card?track=${encodeURIComponent(trackId)}&id=${encodeURIComponent(item.id)}&theme=${theme}`;

  const handleCopy = async () => {
    playClick();
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard is unavailable
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Quiet hairline top navigation */}
      <div className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/roadmap"
            onClick={() => playClick()}
            className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{trackTitle}</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={cardUrl}
              download={`milestone-${item.id}.png`}
              onClick={() => playClick()}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-transparent px-3.5 py-1.5 text-xs font-bold text-foreground transition-[border-color,background-color,transform] duration-150 hover:bg-fd-accent active:scale-[0.96]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save card</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full bg-fd-primary px-4 py-1.5 text-xs font-bold text-fd-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.96]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy link
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Centered bordered architectural shell */}
      <article className="mx-auto flex w-full max-w-5xl flex-1 flex-col lg:border-x lg:border-line">
        {/* Hero: Builder Pitch + Interactive Bklit Radial Dot-Matrix Instrument */}
        <header className="grid grid-cols-1 items-center gap-8 px-4 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          {/* Left: Confident Editorial Pitch */}
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2.5 text-sm">
              <span className="inline-flex items-center gap-2 font-medium text-link">
                <span className="h-2 w-2 rounded-full bg-link" />
                {phase}
              </span>
              {parentTitle && (
                <span className="text-muted-foreground">/ {parentTitle}</span>
              )}
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs leading-none ${statusPillClass(effectiveStatus)}`}
              >
                {STATUS_LABEL[effectiveStatus]}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
              {item.title}
            </h1>

            {item.markdown?.trim() && (
              <div className="mt-5 border-l-2 border-link/50 pl-4">
                <MiniMarkdown content={item.markdown} />
              </div>
            )}

            {/* Primary Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {item.href && (
                <Link
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={
                    item.href.startsWith("http")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  onClick={() => playClick()}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-foreground px-4 py-2 text-sm font-medium text-background transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
                >
                  {getLinkActionLabel(item.href)}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href="/roadmap"
                onClick={() => playClick()}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-transparent px-5 py-2.5 text-sm font-bold text-foreground transition-[background-color,transform] duration-150 hover:bg-fd-accent active:scale-[0.96]"
              >
                Explore full map
              </Link>
            </div>
          </div>

          {/* Right: Interactive Bklit UI Radial Dot Dial (Scrubbable!) */}
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-border bg-fd-card p-4 sm:p-6">
            <div className="h-[270px] w-[270px] sm:h-[300px] sm:w-[300px]">
              <RadialChart
                data={radialData}
                series={RADIAL_SERIES}
                xDataKey="slot"
                angleType="band"
                maxValue={11}
              >
                <RadialAxis showCircle tickCount={24} labels={false} />
                <RadialDotBar />
                <RadialScrubber variant="solid" rest="hidden" />
                <RadialCenter>
                  {(state) => {
                    if (state.datum) {
                      const st = state.datum.status as RoadmapStatus;
                      return (
                        <div className="flex flex-col items-center px-3 text-center">
                          <span className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                            {String(state.datum.slot ?? "")}
                          </span>
                          <span
                            className={`mt-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] leading-none ${statusPillClass(st)}`}
                          >
                            {STATUS_LABEL[st]}
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div className="flex flex-col items-center text-center">
                        <span className="font-sans text-4xl font-semibold tracking-tight text-foreground tabular-nums">
                          {subPct}%
                        </span>
                        <span className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                          {hasSubSkills
                            ? `${subCounts.done} / ${subCounts.total}`
                            : STATUS_LABEL[effectiveStatus]}
                        </span>
                      </div>
                    );
                  }}
                </RadialCenter>
              </RadialChart>
            </div>
          </div>
        </header>

        <div
          className="stripe-divider h-7 w-full border-y border-line"
          aria-hidden="true"
        />

        {/* Interactive Skill Field (Tactile pills + live spotlight detail) */}
        {allLeaves.length > 0 && (
          <section
            aria-label="Skills in this milestone"
            className="bg-tech-pattern px-4 py-8 sm:px-8"
          >
            <div className="flex flex-wrap gap-2">
              {allLeaves.map((skill) => {
                const isSelected = selectedSkillId === skill.id;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      playClick();
                      setSelectedSkillId(skill.id);
                    }}
                    className={`relative inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition-[border-color,background-color,transform] duration-150 active:scale-[0.97] ${
                      isSelected
                        ? "border-link/70 bg-fd-card font-medium text-foreground"
                        : skill.status === "queued"
                          ? "border-dashed border-border bg-transparent text-muted-foreground hover:border-foreground/40"
                          : "border-border bg-fd-card text-foreground hover:border-link/50"
                    }`}
                  >
                    <SkillDot status={skill.status} />
                    <span>{skill.title}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {selectedSkill && (
                <motion.div
                  key={selectedSkill.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="mt-5 rounded-[14px] border border-border bg-fd-card p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <SkillDot status={selectedSkill.status} />
                      <h2 className="text-base font-semibold text-foreground">
                        {selectedSkill.title}
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-xs leading-none ${statusPillClass(selectedSkill.status)}`}
                      >
                        {STATUS_LABEL[selectedSkill.status]}
                      </span>
                    </div>

                    {selectedSkill.href && (
                      <Link
                        href={selectedSkill.href}
                        target={
                          selectedSkill.href.startsWith("http")
                            ? "_blank"
                            : undefined
                        }
                        rel={
                          selectedSkill.href.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                        onClick={() => playClick()}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand-orange hover:underline"
                      >
                        {getLinkActionLabel(selectedSkill.href)}
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>

                  {selectedSkill.markdown?.trim() ? (
                    <div className="mt-3 border-t border-line pt-3">
                      <MiniMarkdown content={selectedSkill.markdown} />
                    </div>
                  ) : (
                    <p className="mt-3 border-t border-line pt-3 text-sm text-muted-foreground">
                      Part of <strong className="text-foreground">{item.title}</strong> under{" "}
                      {phase}.
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}

        {/* Footer: Connected Path + Quiet Journey Progress */}
        <footer className="mt-auto border-t border-line px-4 py-7 sm:px-8">
          {(prevTopic || nextTopic) && (
            <nav aria-label="Adjacent milestones" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {prevTopic ? (
                <Link
                  href={`/roadmap/m/${encodeURIComponent(prevTopic.id)}`}
                  onClick={() => playClick()}
                  className="flex flex-col justify-between rounded-[14px] border border-border bg-fd-card p-3.5 transition-colors hover:border-link/55"
                >
                  <span className="text-xs text-muted-foreground">Previous</span>
                  <span className="mt-1 text-sm font-semibold text-foreground">
                    {prevTopic.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" />
              )}

              <div className="flex flex-col justify-between rounded-[14px] border border-link/50 bg-link/10 p-3.5">
                <span className="text-xs font-medium text-link">
                  Current
                </span>
                <span className="mt-1 text-sm font-semibold text-foreground">
                  {item.title}
                </span>
              </div>

              {nextTopic ? (
                <Link
                  href={`/roadmap/m/${encodeURIComponent(nextTopic.id)}`}
                  onClick={() => playClick()}
                  className="flex flex-col justify-between rounded-[14px] border border-border bg-fd-card p-3.5 transition-colors hover:border-link/55 sm:text-right"
                >
                  <span className="text-xs text-muted-foreground">Next</span>
                  <span className="mt-1 text-sm font-semibold text-foreground">
                    {nextTopic.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" />
              )}
            </nav>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 font-mono text-xs text-muted-foreground tabular-nums">
            <span>
              {trackTitle} · {overall.done}/{overall.total} ({overallPct}%)
            </span>
            <Link href="/roadmap" className="text-link hover:underline">
              Full roadmap
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
