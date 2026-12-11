import type { RoadmapItem, RoadmapStatus } from "./schema";

export interface SkillCounts {
  total: number;
  done: number;
  inProgress: number;
}

export interface MilestoneMatch {
  item: RoadmapItem;
  phase: string;
  parentTitle?: string;
  topId: string;
  topIndex: number;
}

export type AdaptiveLayoutMode =
  | "single-column"
  | "col1-wide"
  | "col2-wide"
  | "both-collapsed"
  | "both-open";

/**
 * Recursively counts leaf/topic skills across a roadmap tree.
 * Organizational containers (`kind: "group"` / `"stack"`) with children are
 * not double-counted as skills themselves.
 */
export function countSkills(items?: RoadmapItem[]): SkillCounts {
  if (!items?.length) return { total: 0, done: 0, inProgress: 0 };
  let total = 0;
  let done = 0;
  let inProgress = 0;
  for (const item of items) {
    if (
      (item.kind === "group" || item.kind === "stack") &&
      item.children?.length
    ) {
      const sub = countSkills(item.children);
      total += sub.total;
      done += sub.done;
      inProgress += sub.inProgress;
    } else {
      total += 1;
      if (item.status === "completed") done += 1;
      if (item.status === "in-progress") inProgress += 1;
      if (item.children?.length) {
        const sub = countSkills(item.children);
        total += sub.total;
        done += sub.done;
        inProgress += sub.inProgress;
      }
    }
  }
  return { total, done, inProgress };
}

/**
 * Derives an honest display status for a parent topic from its nested skills:
 * - No children -> returns `item.status`.
 * - All children completed -> `"completed"`.
 * - Any child in-progress, or partially completed -> `"in-progress"`.
 * - Otherwise -> `"queued"`.
 */
export function deriveEffectiveStatus(item: RoadmapItem): RoadmapStatus {
  if (!item.children?.length) return item.status;
  const { total, done, inProgress } = countSkills(item.children);
  if (total === 0) return item.status;
  if (done === total) return "completed";
  if (inProgress > 0 || done > 0) return "in-progress";
  return "queued";
}

/** Returns true if an item or any of its descendants matches the given status. */
export function matchesStatus(
  item: RoadmapItem,
  status: RoadmapStatus,
): boolean {
  if (item.status === status) return true;
  return Boolean(item.children?.some((child) => matchesStatus(child, status)));
}

/** Maps each top-level item id to its owning phase name (inheriting from previous items). */
export function buildPhaseMap(items: RoadmapItem[]): Record<string, string> {
  const map: Record<string, string> = {};
  let currentPhase = "General";
  for (const item of items) {
    if (item.phase) currentPhase = item.phase;
    map[item.id] = currentPhase;
  }
  return map;
}

/** Splits top-level items into Column 1 and Column 2, inheriting `column` across items. */
export function splitColumns(items: RoadmapItem[]): {
  col1: RoadmapItem[];
  col2: RoadmapItem[];
} {
  const col1: RoadmapItem[] = [];
  const col2: RoadmapItem[] = [];
  let currentCol: 1 | 2 = 1;
  for (const item of items) {
    if (item.column) currentCol = item.column;
    if (currentCol === 2) col2.push(item);
    else col1.push(item);
  }
  return { col1, col2 };
}

/** Determines the desktop adaptive grid mode from column presence and open state. */
export function resolveAdaptiveMode(
  col1: RoadmapItem[],
  col2: RoadmapItem[],
  openMap: Record<string, boolean>,
): AdaptiveLayoutMode {
  if (col1.length === 0 || col2.length === 0) return "single-column";
  const col1Open = col1.some((i) => openMap[i.id]);
  const col2Open = col2.some((i) => openMap[i.id]);
  if (col1Open && !col2Open) return "col1-wide";
  if (!col1Open && col2Open) return "col2-wide";
  if (!col1Open && !col2Open) return "both-collapsed";
  return "both-open";
}

/**
 * Top-level phase accordion toggle for a single topic card:
 * - Closing an open topic keeps siblings in the same phase intact.
 * - Opening a topic closes all topics in OTHER phases while preserving same-phase siblings.
 */
export function toggleBranchAccordion(
  items: RoadmapItem[],
  phaseById: Record<string, string>,
  prev: Record<string, boolean>,
  targetId: string,
): Record<string, boolean> {
  const targetPhase = phaseById[targetId];
  const willOpen = !prev[targetId];
  if (!willOpen) {
    return { ...prev, [targetId]: false };
  }
  const next: Record<string, boolean> = {};
  for (const item of items) {
    if (phaseById[item.id] === targetPhase) {
      next[item.id] = item.id === targetId ? true : Boolean(prev[item.id]);
    }
  }
  return next;
}

/**
 * Toggles an entire phase:
 * - If any topic in that phase is open, closes all topics in that phase.
 * - Otherwise opens all topics in that phase and closes all other phases.
 */
export function togglePhaseAccordion(
  items: RoadmapItem[],
  phaseById: Record<string, string>,
  prev: Record<string, boolean>,
  targetPhase: string,
): Record<string, boolean> {
  const phaseItems = items.filter((i) => phaseById[i.id] === targetPhase);
  const anyPhaseOpen = phaseItems.some((i) => prev[i.id]);
  if (anyPhaseOpen) {
    const next = { ...prev };
    for (const i of phaseItems) next[i.id] = false;
    return next;
  }
  const next: Record<string, boolean> = {};
  for (const i of phaseItems) next[i.id] = true;
  return next;
}

/** Finds any item by id (top-level or nested) along with its phase, parent title, and top-level owner. */
export function findMilestone(
  items: RoadmapItem[],
  targetId: string,
  inheritedPhase = "Roadmap",
  topId?: string,
  topIndex = -1,
): MilestoneMatch | null {
  let currentPhase = inheritedPhase;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.phase) currentPhase = item.phase;
    const ownerId = topId ?? item.id;
    const ownerIdx = topIndex === -1 ? i : topIndex;
    if (item.id === targetId) {
      return {
        item,
        phase: currentPhase,
        topId: ownerId,
        topIndex: ownerIdx,
      };
    }
    if (item.children?.length) {
      const nested = findMilestone(
        item.children,
        targetId,
        currentPhase,
        ownerId,
        ownerIdx,
      );
      if (nested) {
        return {
          ...nested,
          parentTitle: nested.parentTitle ?? item.title,
        };
      }
    }
  }
  return null;
}

/** Collects up to `limit` in-progress nested skills for the header momentum bar. */
export function collectActiveSkills(
  items: RoadmapItem[],
  limit = 3,
  topId?: string,
  out: { item: RoadmapItem; topId: string }[] = [],
): { item: RoadmapItem; topId: string }[] {
  for (const item of items) {
    if (out.length >= limit) break;
    const owner = topId ?? item.id;
    const isContainer = item.kind === "group" || item.kind === "stack";
    if (!isContainer && item.status === "in-progress" && topId) {
      out.push({ item, topId: owner });
    }
    if (item.children?.length) {
      collectActiveSkills(item.children, limit, owner, out);
    }
  }
  return out;
}

/** Collects up to `limit` child skill titles for the OG share card chip preview. */
export function collectLeafTitles(items?: RoadmapItem[], limit = 6): string[] {
  if (!items?.length) return [];
  const out: string[] = [];
  for (const item of items) {
    if (out.length >= limit) break;
    if (
      (item.kind === "group" || item.kind === "stack") &&
      item.children?.length
    ) {
      for (const child of item.children) {
        if (out.length >= limit) break;
        out.push(child.title);
      }
    } else {
      out.push(item.title);
    }
  }
  return out;
}

/** Strips inline Markdown syntax into clean single-line text for share cards & metadata. */
export function stripMarkdown(md?: string): string {
  if (!md) return "";
  return md
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\n+/g, " ")
    .trim();
}
