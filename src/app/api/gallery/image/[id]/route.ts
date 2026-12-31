import { NextResponse } from "next/server";
import {
  resolveDriveAuth,
  resolveDriveFileId,
  type DriveAuth,
} from "@/lib/gallery/drive";

const DRIVE_API = "https://www.googleapis.com/drive/v3/files";
const IMAGE_CACHE_CONTROL =
  "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800";

function clampWidth(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 1200;
  if (n <= 800) return 800;
  if (n <= 1600) return 1600;
  return 2048;
}

async function fetchResizedFromDriveThumbnail(
  driveFileId: string,
  width: number,
  auth: DriveAuth,
): Promise<Response | null> {
  const metaParams = new URLSearchParams({
    fields: "thumbnailLink,mimeType",
    supportsAllDrives: "true",
  });
  if (auth.kind === "apiKey") metaParams.set("key", auth.apiKey);

  const headers: Record<string, string> = {};
  if (auth.kind === "bearer") {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }

  const metaRes = await fetch(
    `${DRIVE_API}/${driveFileId}?${metaParams.toString()}`,
    {
      headers,
      next: { revalidate: 1800 },
    },
  );
  if (!metaRes.ok) return null;

  const meta = (await metaRes.json()) as { thumbnailLink?: string };
  if (!meta.thumbnailLink) return null;

  // Google's server-scaled `=s{width}` render strips original raw EXIF GPS headers
  // and shrinks 20 MB camera files to fast web JPEGs.
  const scaledUrl = meta.thumbnailLink.replace(/=s\d+$/, `=s${width}`);
  const imgRes = await fetch(scaledUrl, { headers });
  if (!imgRes.ok || !imgRes.body) return null;
  return imgRes;
}

async function fetchOriginalFromDrive(
  driveFileId: string,
  auth: DriveAuth,
): Promise<Response | null> {
  const mediaParams = new URLSearchParams({
    alt: "media",
    supportsAllDrives: "true",
  });
  if (auth.kind === "apiKey") mediaParams.set("key", auth.apiKey);

  const headers: Record<string, string> = {};
  if (auth.kind === "bearer") {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }

  const res = await fetch(
    `${DRIVE_API}/${driveFileId}?${mediaParams.toString()}`,
    { headers },
  );
  if (!res.ok || !res.body) return null;
  return res;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^p_[0-9a-f]{16}$/.test(id)) {
    return NextResponse.json({ error: "Invalid image token" }, { status: 400 });
  }

  const driveFileId = await resolveDriveFileId(id);
  if (!driveFileId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const auth = await resolveDriveAuth();
  if (!auth) {
    return NextResponse.json({ error: "Drive not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const width = clampWidth(searchParams.get("w"));

  const upstream =
    (await fetchResizedFromDriveThumbnail(driveFileId, width, auth)) ??
    (await fetchOriginalFromDrive(driveFileId, auth));

  if (!upstream || !upstream.body) {
    return NextResponse.json({ error: "Image fetch failed" }, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") ?? "image/jpeg";
  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": IMAGE_CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
