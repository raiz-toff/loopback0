import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { ROADMAP_CACHE_TAG } from "@/lib/roadmap/github";

export async function POST(req: Request) {
  const secret = process.env.ROADMAP_REVALIDATE_SECRET?.trim();
  if (secret) {
    const provided = req.headers.get("x-roadmap-secret")?.trim();
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  revalidateTag(ROADMAP_CACHE_TAG, "max");
  revalidatePath("/");
  revalidatePath("/full");
  revalidatePath("/roadmap");
  return NextResponse.json({ revalidated: true });
}
