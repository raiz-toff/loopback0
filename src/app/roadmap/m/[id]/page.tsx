import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadRoadmaps } from "@/lib/roadmap/github";
import { countSkills, findMilestone } from "@/lib/roadmap/tree";
import { MilestoneView } from "@/components/roadmap/milestone-view";
import { siteOpenGraph, twitterHandle } from "@/lib/site-metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { data } = await loadRoadmaps();
  const doc = data.roadmaps[0];
  if (!doc) notFound();

  const found = findMilestone(doc.items, id);
  if (!found) notFound();

  const cardImage = `/api/roadmap/card?track=${encodeURIComponent(doc.id)}&id=${encodeURIComponent(id)}`;
  const description = `${found.phase} · ${found.item.title} (${found.item.status}) on Rajkumar Neupane's network engineering roadmap.`;
  const canonical = `/roadmap/m/${encodeURIComponent(id)}`;

  return {
    title: `${found.item.title} · Roadmap`,
    description,
    alternates: { canonical },
    openGraph: {
      ...siteOpenGraph,
      title: `${found.item.title} · Roadmap · Rajkumar Neupane`,
      description,
      url: canonical,
      images: [{ url: cardImage, width: 1200, height: 630, alt: found.item.title }],
    },
    twitter: {
      card: "summary_large_image",
      site: twitterHandle,
      creator: twitterHandle,
      title: `${found.item.title} · Roadmap · Rajkumar Neupane`,
      description,
      images: [cardImage],
    },
  };
}

export default async function MilestoneDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data } = await loadRoadmaps();
  const doc = data.roadmaps[0];
  if (!doc) notFound();

  const found = findMilestone(doc.items, id);
  if (!found) notFound();

  const prev = found.topIndex > 0 ? doc.items[found.topIndex - 1] : null;
  const next =
    found.topIndex >= 0 && found.topIndex < doc.items.length - 1
      ? doc.items[found.topIndex + 1]
      : null;

  return (
    <MilestoneView
      trackId={doc.id}
      trackTitle={doc.title}
      phase={found.phase}
      parentTitle={found.parentTitle}
      item={found.item}
      prevTopic={prev ? { id: prev.id, title: prev.title } : null}
      nextTopic={next ? { id: next.id, title: next.title } : null}
      overall={countSkills(doc.items)}
    />
  );
}
