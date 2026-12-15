import Link from "next/link";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import { loadRoadmaps } from "@/lib/roadmap/github";
import { countSkills } from "@/lib/roadmap/tree";

export default async function RoadmapPanel() {
  const { data } = await loadRoadmaps();
  const primary = data.roadmaps[0];
  const counts = primary ? countSkills(primary.items) : null;

  return (
    <Panel id="roadmap">
      <PanelHeader className="flex items-baseline justify-between gap-3">
        <PanelTitle>Roadmap</PanelTitle>
        {counts && counts.total > 0 ? (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {counts.done}/{counts.total} done
          </span>
        ) : null}
      </PanelHeader>

      <PanelContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          I track my progress toward becoming a network engineer (labs, certifications, and skills) on one page.
        </p>

        <Link
          href="/roadmap"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-sm border border-border bg-background px-3.5 py-2 font-mono text-xs font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-muted/40"
        >
          <span className="h-1.5 w-1.5 rounded-xs bg-brand-orange" aria-hidden />
          <span>View roadmap</span>
          <span aria-hidden>→</span>
        </Link>
      </PanelContent>
    </Panel>
  );
}
