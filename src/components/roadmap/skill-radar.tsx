"use client";

import { useMemo } from "react";
import type { RoadmapItem } from "@/lib/roadmap/schema";
import { countSkills } from "@/lib/roadmap/tree";

interface DomainStat {
  key: string;
  label: string;
  done: number;
  inProgress: number;
  total: number;
  donePct: number;
  inProgressPct: number;
}

function buildDomainStats(items: RoadmapItem[]): DomainStat[] {
  const phaseGroups: { key: string; label: string; items: RoadmapItem[] }[] = [];
  let current = "General";

  for (const item of items) {
    if (item.phase) current = item.phase;
    let group = phaseGroups.find((g) => g.label === current);
    if (!group) {
      group = {
        key: `phase-${phaseGroups.length}`,
        label: current,
        items: [],
      };
      phaseGroups.push(group);
    }
    group.items.push(item);
  }

  return phaseGroups.map((group) => {
    const { total, done, inProgress } = countSkills(group.items);
    const donePct = total > 0 ? Math.round((done / total) * 100) : 0;
    const inProgressPct =
      total > 0 ? Math.round((inProgress / total) * 100) : 0;
    return {
      key: group.key,
      label: group.label,
      done,
      inProgress,
      total,
      donePct,
      inProgressPct,
    };
  });
}

/**
 * Horizontal per-domain progress breakdown styled with the site's hairline
 * panel grammar (sharp borders, mono labels, green/amber LED accents).
 */
export function SkillRadar({ items }: { items: RoadmapItem[] }) {
  const domains = useMemo(() => buildDomainStats(items), [items]);

  if (domains.length === 0) return null;

  return (
    <div className="w-full rounded-md border border-line bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="font-mono text-xs font-medium text-foreground">
          Domain Progress
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          done / total
        </span>
      </div>

      <div className="space-y-3 p-4">
        {domains.map((domain) => (
          <div key={domain.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="font-medium text-foreground">
                {domain.label}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {domain.done}/{domain.total} ·{" "}
                <span className="font-semibold text-foreground">
                  {domain.donePct}%
                </span>
              </span>
            </div>

            <div
              className="flex h-1.5 w-full overflow-hidden rounded-xs bg-muted"
              role="progressbar"
              aria-label={`${domain.label}: ${domain.donePct}% done`}
              aria-valuenow={domain.donePct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              {domain.donePct > 0 && (
                <div
                  className="h-full bg-brand-green transition-[width] duration-300"
                  style={{ width: `${domain.donePct}%` }}
                />
              )}
              {domain.inProgressPct > 0 && (
                <div
                  className="h-full bg-brand-orange transition-[width] duration-300"
                  style={{ width: `${domain.inProgressPct}%` }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
