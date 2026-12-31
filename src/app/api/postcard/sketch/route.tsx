import { ImageResponse } from "next/og";
import { decodeSketchToken } from "@/lib/postcard-sketch-codec";
import { sketchToSvgPath, type SketchPayload } from "@/lib/postcard-sketch";

export function buildPostcardSvg(sketch: SketchPayload): {
  svg: string;
  width: number;
  height: number;
} {
  const pad = 18;
  const width = sketch.w + pad * 2;
  const height = sketch.h + pad * 2;
  const pathD = sketchToSvgPath(sketch);
  const inset = 5;
  const innerW = width - inset * 2;
  const innerH = height - inset * 2;

  // Architectural Signal + Guard Stitch postcard sheet:
  // outer 1px solid #e4e4e7 border (rx=7.2), inner 2px/4px stitched PCB guard trace,
  // 4×4px square corner via test-pads, and crisp #18181b ink strokes.
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">`,
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="7.2" fill="#fafafa" stroke="#e4e4e7"/>`,
    `<rect x="${inset}" y="${inset}" width="${innerW}" height="${innerH}" rx="4.5" stroke="#d4d4d8" stroke-opacity="0.7" stroke-dasharray="2 4"/>`,
    `<rect x="${inset - 1.5}" y="${inset - 1.5}" width="3.5" height="3.5" fill="#fafafa" stroke="#a1a1aa" stroke-width="0.9"/>`,
    `<rect x="${width - inset - 2}" y="${inset - 1.5}" width="3.5" height="3.5" fill="#fafafa" stroke="#a1a1aa" stroke-width="0.9"/>`,
    `<rect x="${inset - 1.5}" y="${height - inset - 2}" width="3.5" height="3.5" fill="#fafafa" stroke="#a1a1aa" stroke-width="0.9"/>`,
    `<rect x="${width - inset - 2}" y="${height - inset - 2}" width="3.5" height="3.5" fill="#fafafa" stroke="#a1a1aa" stroke-width="0.9"/>`,
    `<g transform="translate(${pad} ${pad})">`,
    `<path d="${pathD}" stroke="#18181b" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"/>`,
    `</g>`,
    `</svg>`,
  ].join("");

  return { svg, width, height };
}

export function createPostcardPngResponse(sketch: SketchPayload): ImageResponse {
  const { svg, width, height } = buildPostcardSvg(sketch);
  const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
  const scale = 2;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#fafafa",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dataUri}
          alt=""
          width={width * scale}
          height={height * scale}
        />
      </div>
    ),
    {
      width: width * scale,
      height: height * scale,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    }
  );
}

export async function renderPostcardPngBase64(
  sketch: SketchPayload
): Promise<string | null> {
  try {
    const res = createPostcardPngResponse(sketch);
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.toString("base64");
  } catch {
    return null;
  }
}

/**
 * GET /api/postcard/sketch?d=<token> — renders a visitor's handwritten postcard
 * strokes as a crisp 2× Retina `image/png` (accepted by GitHub Camo & email clients),
 * or `image/svg+xml` when `&format=svg` is passed.
 */
export function GET(request: Request): Response {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("d") ?? "";
  const format = searchParams.get("format");
  const sketch = decodeSketchToken(token);

  if (!sketch) {
    return new Response("Invalid sketch token", { status: 400 });
  }

  if (format === "svg") {
    const { svg } = buildPostcardSvg(sketch);
    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return createPostcardPngResponse(sketch);
}
