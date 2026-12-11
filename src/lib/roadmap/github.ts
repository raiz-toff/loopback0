import { readFile } from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { RoadmapSeedSchema, type RoadmapSeed } from "./schema";
import { SEED_ROADMAPS } from "./seed";

export const ROADMAP_CACHE_TAG = "roadmap";
const GIST_FILENAME = "roadmap.json";
const GITHUB_USERNAME = "raiz-toff";

export interface GitHubActivitySeries {
  data: number[];
  endDate: string;
}

/**
 * Fetches daily GitHub contribution counts for the last `weeks` weeks
 * (oldest first) for the 3D ActivityTerrain header widget.
 */
export async function loadGitHubActivity(
  weeks = 26,
): Promise<GitHubActivitySeries | null> {
  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`,
      { next: { revalidate: 86400 } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      contributions?: { date: string; count: number }[];
    };
    const list = json.contributions;
    if (!list?.length) return null;
    const recent = list.slice(-(weeks * 7));
    const last = recent.at(-1);
    if (!last) return null;
    return {
      data: recent.map((d) => d.count),
      endDate: last.date,
    };
  } catch {
    return null;
  }
}

async function readLocalRoadmapJson(): Promise<RoadmapSeed> {
  try {
    const filePath = path.join(process.cwd(), "src/lib/roadmap/roadmap.json");
    const raw = await readFile(filePath, "utf8");
    return RoadmapSeedSchema.parse(JSON.parse(raw));
  } catch {
    return SEED_ROADMAPS;
  }
}

async function fetchFromGitHub(): Promise<RoadmapSeed> {
  const gistId = process.env.ROADMAP_GIST_ID?.trim();
  const rawUrl = process.env.ROADMAP_GITHUB_URL?.trim();
  const token = process.env.GITHUB_TOKEN?.trim();

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  if (gistId) {
    const res = await fetch(`https://api.github.com/gists/${gistId}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Gist fetch failed (${res.status})`);
    const data = (await res.json()) as {
      files?: Record<string, { content?: string }>;
    };
    const content = data.files?.[GIST_FILENAME]?.content;
    if (!content) return SEED_ROADMAPS;
    return RoadmapSeedSchema.parse(JSON.parse(content));
  }

  if (rawUrl) {
    const res = await fetch(rawUrl, { headers, cache: "no-store" });
    if (!res.ok) throw new Error(`GitHub raw fetch failed (${res.status})`);
    return RoadmapSeedSchema.parse(await res.json());
  }

  return SEED_ROADMAPS;
}

const getCachedRoadmaps = unstable_cache(fetchFromGitHub, ["roadmap-github"], {
  tags: [ROADMAP_CACHE_TAG],
  revalidate: 60,
});

/**
 * Loads roadmaps from GitHub (Gist or raw URL) with a 60s tag-revalidated
 * cache, falling back to the minimal local seed when unconfigured.
 */
export async function loadRoadmaps(): Promise<{
  data: RoadmapSeed;
  source: "github" | "seed";
}> {
  const useLocal = process.env.ROADMAP_USE_LOCAL?.trim() === "true";

  if (useLocal) {
    return { data: await readLocalRoadmapJson(), source: "seed" };
  }

  const hasRemote = Boolean(
    process.env.ROADMAP_GIST_ID?.trim() || process.env.ROADMAP_GITHUB_URL?.trim(),
  );
  if (!hasRemote) {
    return { data: SEED_ROADMAPS, source: "seed" };
  }

  try {
    const data = await getCachedRoadmaps();
    return { data, source: "github" };
  } catch {
    return { data: SEED_ROADMAPS, source: "seed" };
  }
}
