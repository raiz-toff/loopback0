import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { GALLERY_CACHE_TAG } from "@/lib/gallery/drive";

export async function POST(req: Request) {
  const secret = process.env.GALLERY_REVALIDATE_SECRET?.trim();
  if (secret) {
    const provided = req.headers.get("x-gallery-secret")?.trim();
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  revalidateTag(GALLERY_CACHE_TAG, "max");
  revalidatePath("/gallery");
  return NextResponse.json({ revalidated: true });
}
