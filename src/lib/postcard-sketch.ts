export type SketchPoint = [x: number, y: number];

export type SketchPayload = {
  /** Logical canvas width (e.g. 300). */
  w: number;
  /** Logical canvas height (e.g. 112). */
  h: number;
  /** Polyline strokes in logical [0..w, 0..h] coordinates. */
  strokes: SketchPoint[][];
};

export const SKETCH_WIDTH = 440;
export const SKETCH_HEIGHT = 172;
export const MAX_SKETCH_STROKES = 140;
export const MAX_SKETCH_POINTS = 3600;

function roundHalf(n: number): number {
  return Math.round(n * 2) / 2;
}

/**
 * Validates and normalizes an untrusted sketch payload, clamping coordinates
 * and bounding total stroke/point counts.
 */
export function validateSketchPayload(raw: unknown): SketchPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const w = typeof obj.w === "number" && Number.isFinite(obj.w) ? Math.round(obj.w) : 0;
  const h = typeof obj.h === "number" && Number.isFinite(obj.h) ? Math.round(obj.h) : 0;
  if (w < 100 || w > 600 || h < 60 || h > 400) return null;
  if (!Array.isArray(obj.strokes) || obj.strokes.length === 0) return null;
  if (obj.strokes.length > MAX_SKETCH_STROKES) return null;

  const strokes: SketchPoint[][] = [];
  let totalPoints = 0;

  for (const rawStroke of obj.strokes) {
    if (!Array.isArray(rawStroke) || rawStroke.length === 0) continue;
    const pts: SketchPoint[] = [];
    for (const pt of rawStroke) {
      if (!Array.isArray(pt) || pt.length < 2) continue;
      const x = Number(pt[0]);
      const y = Number(pt[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      totalPoints += 1;
      if (totalPoints > MAX_SKETCH_POINTS) return null;
      pts.push([
        roundHalf(Math.max(0, Math.min(w, x))),
        roundHalf(Math.max(0, Math.min(h, y))),
      ]);
    }
    if (pts.length > 0) strokes.push(pts);
  }

  if (strokes.length === 0) return null;
  return { w, h, strokes };
}

function fmt(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/**
 * Converts a `SketchPayload` into a single smoothed quadratic-Bézier SVG `<path d="...">`
 * string suitable for both `currentColor` web rendering and standalone SVG cards.
 */
export function sketchToSvgPath(sketch: SketchPayload): string {
  const parts: string[] = [];

  for (const stroke of sketch.strokes) {
    if (stroke.length === 0) continue;
    const first = stroke[0]!;
    if (stroke.length === 1) {
      parts.push(`M${fmt(first[0])} ${fmt(first[1])}l0.1 0`);
      continue;
    }
    if (stroke.length === 2) {
      const second = stroke[1]!;
      parts.push(`M${fmt(first[0])} ${fmt(first[1])}L${fmt(second[0])} ${fmt(second[1])}`);
      continue;
    }

    let cmd = `M${fmt(first[0])} ${fmt(first[1])}`;
    for (let i = 1; i < stroke.length - 1; i++) {
      const curr = stroke[i]!;
      const next = stroke[i + 1]!;
      const mx = (curr[0] + next[0]) / 2;
      const my = (curr[1] + next[1]) / 2;
      cmd += `Q${fmt(curr[0])} ${fmt(curr[1])} ${fmt(mx)} ${fmt(my)}`;
    }
    const last = stroke[stroke.length - 1]!;
    cmd += `L${fmt(last[0])} ${fmt(last[1])}`;
    parts.push(cmd);
  }

  return parts.join("");
}
