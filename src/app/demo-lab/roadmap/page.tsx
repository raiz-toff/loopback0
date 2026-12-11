import { JourneyStage } from "@/components/roadmap/journey-stage";
import { loadGitHubActivity, loadRoadmaps } from "@/lib/roadmap/github";

export default async function DemoLabRoadmapPage() {
  const [{ data }, activity] = await Promise.all([
    loadRoadmaps(),
    loadGitHubActivity(30),
  ]);
  const primary = data.roadmaps[0];

  if (!primary) return null;

  return <JourneyStage doc={primary} activity={activity ?? undefined} />;
}
