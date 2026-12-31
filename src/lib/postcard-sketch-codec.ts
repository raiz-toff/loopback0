import { deflateRawSync, inflateRawSync } from "node:zlib";
import {
  validateSketchPayload,
  type SketchPayload,
} from "./postcard-sketch";

const MAX_TOKEN_CHARS = 8192;
const MAX_INFLATED_BYTES = 32 * 1024;

/**
 * Compresses a validated `SketchPayload` into a compact URL-safe token (`d=...`)
 * for `/api/postcard/sketch?d=<token>`.
 */
export function encodeSketchToken(sketch: SketchPayload): string {
  const compact = JSON.stringify([sketch.w, sketch.h, sketch.strokes]);
  return deflateRawSync(Buffer.from(compact, "utf8"), { level: 9 }).toString(
    "base64url"
  );
}

/**
 * Safely inflates and validates a URL token back into a `SketchPayload`.
 */
export function decodeSketchToken(token: string): SketchPayload | null {
  if (!token || token.length > MAX_TOKEN_CHARS) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;

  try {
    const buf = Buffer.from(token, "base64url");
    const raw = inflateRawSync(buf, {
      maxOutputLength: MAX_INFLATED_BYTES,
    }).toString("utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== 3) return null;
    return validateSketchPayload({
      w: parsed[0],
      h: parsed[1],
      strokes: parsed[2],
    });
  } catch {
    return null;
  }
}
