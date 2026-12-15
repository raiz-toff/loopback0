import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { ROADMAP_CACHE_TAG } from "@/lib/roadmap/github";
import { RoadmapSeedSchema } from "@/lib/roadmap/schema";

const GIST_FILENAME = "roadmap.json";

function verifySecret(req: Request): NextResponse | null {
  const configured = process.env.ROADMAP_REVALIDATE_SECRET?.trim();
  if (!configured) {
    return NextResponse.json(
      { error: "ROADMAP_REVALIDATE_SECRET is not configured on the server." },
      { status: 503 },
    );
  }

  const provided = req.headers.get("x-roadmap-secret")?.trim() ?? "";
  const a = Buffer.from(configured);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}

/** Verifies the owner secret so the edit UI can unlock before editing. */
export async function GET(req: Request) {
  const authError = verifySecret(req);
  if (authError) return authError;
  return NextResponse.json({ authenticated: true });
}

/** Validates and writes updated `roadmap.json` to GitHub Gist, then revalidates cache. */
export async function POST(req: Request) {
  const authError = verifySecret(req);
  if (authError) return authError;

  const gistId = process.env.ROADMAP_GIST_ID?.trim();
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!gistId || !token) {
    return NextResponse.json(
      { error: "ROADMAP_GIST_ID and GITHUB_TOKEN must be configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RoadmapSeedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Roadmap schema validation failed.",
        issues: parsed.error.issues.slice(0, 5),
      },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const stamped = {
    ...parsed.data,
    updatedAt: now,
    roadmaps: parsed.data.roadmaps.map((r) => ({ ...r, updatedAt: now })),
  };

  const ghRes = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: "PATCH",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: `${JSON.stringify(stamped, null, 2)}\n`,
        },
      },
    }),
  });

  if (!ghRes.ok) {
    return NextResponse.json(
      { error: `GitHub Gist update failed (${ghRes.status}).` },
      { status: 502 },
    );
  }

  revalidateTag(ROADMAP_CACHE_TAG, "max");
  revalidatePath("/");
  revalidatePath("/full");
  revalidatePath("/roadmap");
  return NextResponse.json({ saved: true, updatedAt: now });
}
