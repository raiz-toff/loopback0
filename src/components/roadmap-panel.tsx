import { loadRoadmaps } from "@/lib/roadmap/github";
import { HomeRoadmapStage } from "./roadmap/home-roadmap-stage";

export default async function RoadmapPanel() {
  const { data } = await loadRoadmaps();
  const primary = data.roadmaps[0];
  if (!primary) return null;

  return <HomeRoadmapStage doc={primary} />;
}
