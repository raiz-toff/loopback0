import type { Metadata } from "next";
import { JourneyStage } from "@/components/roadmap/journey-stage";
import { loadGitHubActivity, loadRoadmaps } from "@/lib/roadmap/github";
import { siteOpenGraph, twitterHandle } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await loadRoadmaps();
  const primary = data.roadmaps[0];
  const title = "Network engineering learning roadmap";
  const description =
    "Live progress across Cisco CCNA, Linux, Proxmox, network automation, and hardware engineering milestones by Rajkumar Neupane.";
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
      title: `${title} · Rajkumar Neupane`,
      description,
      ...(ogImage
        ? { images: [{ url: ogImage, width: 1200, height: 630, alt: title }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      site: twitterHandle,
      creator: twitterHandle,
      title: `${title} · Rajkumar Neupane`,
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
