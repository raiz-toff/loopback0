import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadRoadmaps } from "@/lib/roadmap/github";
import { countSkills, findMilestone } from "@/lib/roadmap/tree";
import { MilestoneView } from "@/components/roadmap/milestone-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { data } = await loadRoadmaps();
  const doc = data.roadmaps[0];
  if (!doc) return { title: "Milestone" };

  const found = findMilestone(doc.items, id);
  if (!found) return { title: "Milestone" };

  const cardImage = `/api/roadmap/card?track=${encodeURIComponent(doc.id)}&id=${encodeURIComponent(id)}`;
  const description = `${found.phase} · ${found.item.title} (${found.item.status}) — ${doc.title}`;

  return {
    title: `${found.item.title} · ${doc.title}`,
    description,
    alternates: { canonical: `/roadmap/m/${encodeURIComponent(id)}` },
    openGraph: {
      title: `${found.item.title} · ${doc.title}`,
      description,
      url: `/roadmap/m/${encodeURIComponent(id)}`,
      images: [{ url: cardImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${found.item.title} · ${doc.title}`,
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
