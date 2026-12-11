import type { Metadata } from "next";
import { JourneyStage } from "@/components/roadmap/journey-stage";
import { loadGitHubActivity, loadRoadmaps } from "@/lib/roadmap/github";
import { siteOpenGraph } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await loadRoadmaps();
  const primary = data.roadmaps[0];
  const title = primary?.title ?? "This Is How It's Going";
  const description =
    primary?.description ??
    "I will become a network engineer, keeping track of it here.";
  const firstId = primary?.items[0]?.id;
  const ogImage = primary && firstId
    ? `/api/roadmap/card?track=${encodeURIComponent(primary.id)}&id=${encodeURIComponent(firstId)}&theme=dark`
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: "/roadmap" },
    openGraph: {
      ...siteOpenGraph,
      url: "/roadmap",
      title,
      description,
      ...(ogImage
        ? { images: [{ url: ogImage, width: 1200, height: 630 }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function RoadmapPage() {
  const [{ data }, activity] = await Promise.all([
    loadRoadmaps(),
    loadGitHubActivity(30),
  ]);
  const primary = data.roadmaps[0];

  if (!primary) return null;

  return <JourneyStage doc={primary} activity={activity ?? undefined} />;
}
