import { loadRoadmaps } from "@/lib/roadmap/github";
import { RoadmapEditor } from "@/components/roadmap/roadmap-editor";

export const metadata = {
  title: "Roadmap Owner Editor",
  robots: { index: false, follow: false },
};

export default async function RoadmapEditPage() {
  const { data, source } = await loadRoadmaps();
  return <RoadmapEditor initialSeed={data} source={source} />;
}
