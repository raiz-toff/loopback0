import {
  SKETCH_HEIGHT,
  SKETCH_WIDTH,
  type SketchPoint,
} from "./postcard-sketch";

export type RecognizedShapeKind =
  | "line"
  | "circle"
  | "rectangle"
  | "triangle"
  | "heart"
  | "star";

export type RecognizedShape = {
  kind: RecognizedShapeKind;
  strokes: SketchPoint[][];
};

function clampPt(
  x: number,
  y: number,
  w = SKETCH_WIDTH,
  h = SKETCH_HEIGHT
): SketchPoint {
  return [
    Math.round(Math.max(2, Math.min(w - 2, x)) * 2) / 2,
    Math.round(Math.max(2, Math.min(h - 2, y)) * 2) / 2,
  ];
}

function dist(a: SketchPoint, b: SketchPoint): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function pathLength(pts: SketchPoint[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1]!, pts[i]!);
  }
  return len;
}

function getBBox(pts: SketchPoint[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    diag: Math.hypot(width, height),
  };
}

/** Ramer-Douglas-Peucker polyline simplification. */
function simplifyRdp(pts: SketchPoint[], epsilon: number): SketchPoint[] {
  if (pts.length <= 2) return pts;
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  const denom = Math.hypot(dx, dy);

  let maxDist = 0;
  let index = 0;

  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!;
    const d =
      denom < 0.001
        ? dist(p, first)
        : Math.abs(dy * p[0] - dx * p[1] + last[0] * first[1] - last[1] * first[0]) /
          denom;
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyRdp(pts.slice(0, index + 1), epsilon);
    const right = simplifyRdp(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

/** Chaikin corner-cutting pass for silky freehand ink curves. */
function chaikinSmooth(pts: SketchPoint[], iterations = 1): SketchPoint[] {
  if (pts.length < 3) return pts;
  let cur = pts;
  for (let it = 0; it < iterations; it++) {
    const next: SketchPoint[] = [cur[0]!];
    for (let i = 0; i < cur.length - 1; i++) {
      const p0 = cur[i]!;
      const p1 = cur[i + 1]!;
      next.push([
        0.75 * p0[0] + 0.25 * p1[0],
        0.75 * p0[1] + 0.25 * p1[1],
      ]);
      next.push([
        0.25 * p0[0] + 0.75 * p1[0],
        0.25 * p0[1] + 0.75 * p1[1],
      ]);
    }
    next.push(cur[cur.length - 1]!);
    cur = next;
  }
  return cur;
}

/**
 * Finds the nearest existing stroke endpoint within `radiusPx` so multi-stroke
 * drawings attach cleanly at corners and junctions.
 */
export function findSnapTarget(
  pt: SketchPoint,
  existingStrokes: SketchPoint[][],
  radiusPx = 8.5
): SketchPoint | null {
  let best: SketchPoint | null = null;
  let bestDist = radiusPx;

  for (const s of existingStrokes) {
    if (s.length === 0) continue;
    const candidates = [s[0]!, s[s.length - 1]!];
    for (const c of candidates) {
      const d = dist(pt, c);
      if (d <= bestDist) {
        bestDist = d;
        best = c;
      }
    }
  }
  return best;
}

/**
 * Smooths a raw freehand stroke, decimates micro-jitter, and magnetically welds
 * start/end points onto nearby vertices (or self-closes loops).
 */
export function smoothAndSnapStroke(
  raw: SketchPoint[],
  existingStrokes: SketchPoint[][]
): SketchPoint[] {
  if (raw.length === 0) return raw;
  if (raw.length === 1) {
    const snapped = findSnapTarget(raw[0]!, existingStrokes, 6);
    return [snapped ?? clampPt(raw[0]![0], raw[0]![1])];
  }

  let pts = chaikinSmooth(raw, 1);
  pts = simplifyRdp(pts, 0.75).map(([x, y]) => clampPt(x, y));

  const startSnap = findSnapTarget(pts[0]!, existingStrokes, 8.5);
  if (startSnap) pts[0] = [startSnap[0], startSnap[1]];

  const len = pathLength(pts);
  const selfCloseDist = dist(pts[0]!, pts[pts.length - 1]!);
  if (len > 36 && selfCloseDist <= 11) {
    // Cleanly close loop back to its own start vertex
    pts[pts.length - 1] = [pts[0]![0], pts[0]![1]];
  } else {
    const endSnap = findSnapTarget(pts[pts.length - 1]!, existingStrokes, 8.5);
    if (endSnap && dist(pts[0]!, endSnap) > 4) {
      pts[pts.length - 1] = [endSnap[0], endSnap[1]];
    }
  }

  return pts;
}

function polygonSignedArea(pts: SketchPoint[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(area) / 2;
}

function makeEllipseStroke(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  steps = 32
): SketchPoint[] {
  const out: SketchPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push(clampPt(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry));
  }
  return out;
}

function makeHeartStroke(
  cx: number,
  cy: number,
  width: number,
  height: number
): SketchPoint[] {
  // Classic parametric heart normalized to [cx ± width/2, cy ± height/2]
  const raw: [number, number][] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    );
    raw.push([hx, hy]);
  }
  // Parametric bounds: hx in [-16, 16], hy in [-11.9, 17]
  return raw.map(([hx, hy]) =>
    clampPt(
      cx + (hx / 32) * width,
      cy + ((hy - 2.5) / 29) * height
    )
  );
}

function makeStarStroke(cx: number, cy: number, r: number): SketchPoint[] {
  const inner = r * 0.4;
  const pts: SketchPoint[] = [];
  for (let i = 0; i <= 10; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(clampPt(cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad));
  }
  return pts;
}

function segmentsIntersect(
  p1: SketchPoint,
  p2: SketchPoint,
  p3: SketchPoint,
  p4: SketchPoint
): boolean {
  const ccw = (a: SketchPoint, b: SketchPoint, c: SketchPoint) =>
    (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
  return (
    ccw(p1, p3, p4) !== ccw(p2, p3, p4) && ccw(p1, p2, p3) !== ccw(p1, p2, p4)
  );
}

function countSelfIntersections(pts: SketchPoint[]): number {
  let count = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = i + 2; j < pts.length - 1; j++) {
      if (i === 0 && j === pts.length - 2) continue;
      if (segmentsIntersect(pts[i]!, pts[i + 1]!, pts[j]!, pts[j + 1]!)) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Geometric QuickShape recognizer: inspects a drawn stroke and, if it clearly
 * matches a line, circle, rectangle, triangle, heart, or 5-point star, returns
 * the crisp fitted vector strokes. Returns `null` for handwriting/scribbles.
 *
 * When `heldStill` is false (immediate pointer release), enforces a larger
 * minimum size (`>= 28px` loops, `>= 38px` lines) so small handwritten letters
 * (`o`, `e`, `l`, `t`, `i`) stay natural freehand ink.
 */
export function recognizeSmartShape(
  pts: SketchPoint[],
  heldStill = false
): RecognizedShape | null {
  if (pts.length < 5) return null;
  const totalLen = pathLength(pts);
  const minLineLen = heldStill ? 22 : 38;
  if (totalLen < minLineLen) return null;

  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const directDist = dist(first, last);
  const box = getBBox(pts);

  // 1. Straight Line: direct chord is >= 93.5% of arc length and max perp deviation is small
  const lineRatio = heldStill ? 0.915 : 0.945;
  if (directDist >= minLineLen && directDist / totalLen >= lineRatio) {
    const simplified = simplifyRdp(pts, Math.max(3, directDist * 0.048));
    if (simplified.length === 2) {
      let [x0, y0] = first;
      let [x1, y1] = last;
      const angleDeg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      const absDeg = Math.abs(angleDeg);
      // Gently snap near-horizontal / near-vertical lines within 5.5 degrees
      if (absDeg <= 5.5 || Math.abs(absDeg - 180) <= 5.5) {
        const midY = (y0 + y1) / 2;
        y0 = midY;
        y1 = midY;
      } else if (Math.abs(absDeg - 90) <= 5.5) {
        const midX = (x0 + x1) / 2;
        x0 = midX;
        x1 = midX;
      }
      return {
        kind: "line",
        strokes: [[clampPt(x0, y0), clampPt(x1, y1)]],
      };
    }
  }

  // Remaining shapes are closed loops
  const minLoopBox = heldStill ? 16 : 28;
  if (box.width < minLoopBox || box.height < minLoopBox) return null;
  const closeThreshold = Math.max(18, box.diag * 0.34);
  if (directDist > closeThreshold) return null;

  const closed = [...pts, first];
  const coarse = simplifyRdp(closed, Math.max(4, box.diag * 0.085));
  const selfCrossings = countSelfIntersections(coarse);

  // 2. Drawn 5-point Star (classic criss-cross star gesture has 4–6 self-intersections)
  if (
    selfCrossings >= 3 &&
    coarse.length >= 5 &&
    coarse.length <= 10 &&
    box.width / box.height >= 0.65 &&
    box.width / box.height <= 1.55
  ) {
    const r = Math.min(box.width, box.height) / 2;
    return {
      kind: "star",
      strokes: [makeStarStroke(box.cx, box.cy, r)],
    };
  }

  if (selfCrossings > 1) return null;

  // 3. Heart: closed loop starting/dipping at top center cleft & peaking at bottom center point
  const topDipPts = pts.filter(
    ([x, y]) =>
      Math.abs(x - box.cx) < box.width * 0.22 &&
      y > box.minY + box.height * 0.08 &&
      y < box.minY + box.height * 0.45
  );
  const bottomTipPts = pts.filter(
    ([x, y]) =>
      Math.abs(x - box.cx) < box.width * 0.22 && y >= box.maxY - box.height * 0.14
  );
  const leftLobe = pts.some(
    ([x, y]) => x <= box.minX + box.width * 0.15 && y < box.cy
  );
  const rightLobe = pts.some(
    ([x, y]) => x >= box.maxX - box.width * 0.15 && y < box.cy
  );
  const bottomNarrow = !pts.some(
    ([x, y]) =>
      y > box.maxY - box.height * 0.16 && Math.abs(x - box.cx) > box.width * 0.34
  );

  if (
    topDipPts.length >= 1 &&
    bottomTipPts.length >= 1 &&
    leftLobe &&
    rightLobe &&
    bottomNarrow &&
    box.width / box.height >= 0.7 &&
    box.width / box.height <= 1.55
  ) {
    // Verify both left and right halves actually rise above the center cleft
    const cleftY = Math.min(...topDipPts.map((p) => p[1]));
    const leftTopY = Math.min(
      ...pts.filter(([x]) => x < box.cx - box.width * 0.12).map((p) => p[1]),
      Infinity
    );
    const rightTopY = Math.min(
      ...pts.filter(([x]) => x > box.cx + box.width * 0.12).map((p) => p[1]),
      Infinity
    );
    if (
      cleftY - leftTopY >= box.height * 0.07 &&
      cleftY - rightTopY >= box.height * 0.07
    ) {
      return {
        kind: "heart",
        strokes: [makeHeartStroke(box.cx, box.cy, box.width, box.height)],
      };
    }
  }

  // 4. Circle / Ellipse: measure normalized radial variance around bounding-box center
  const rx = box.width / 2;
  const ry = box.height / 2;
  let normRadSum = 0;
  const normRads: number[] = [];
  for (const [x, y] of pts) {
    const nr = Math.hypot((x - box.cx) / rx, (y - box.cy) / ry);
    normRads.push(nr);
    normRadSum += nr;
  }
  const meanNr = normRadSum / pts.length;
  const varianceNr =
    normRads.reduce((acc, v) => acc + Math.pow(v - meanNr, 2), 0) / pts.length;
  const stdNr = Math.sqrt(varianceNr);

  const area = polygonSignedArea(pts);
  const fillRatio = area / (box.width * box.height);

  // Ideal ellipse has fillRatio = pi/4 ≈ 0.785 and stdNr ≈ 0
  if (
    stdNr < 0.135 &&
    fillRatio >= 0.64 &&
    fillRatio <= 0.88 &&
    box.width / box.height >= 0.5 &&
    box.width / box.height <= 2.0
  ) {
    // Snap near-circles (aspect 0.82..1.22) to a true uniform circle
    const aspect = box.width / box.height;
    const finalRx = aspect >= 0.82 && aspect <= 1.22 ? (rx + ry) / 2 : rx;
    const finalRy = aspect >= 0.82 && aspect <= 1.22 ? (rx + ry) / 2 : ry;
    return {
      kind: "circle",
      strokes: [makeEllipseStroke(box.cx, box.cy, finalRx, finalRy)],
    };
  }

  // 5. Triangle: 3 corners (coarse closed polyline has 4 vertices: v0, v1, v2, v0)
  const triSimplified = simplifyRdp(closed, Math.max(5, box.diag * 0.1));
  if (
    triSimplified.length === 4 &&
    fillRatio >= 0.32 &&
    fillRatio <= 0.64
  ) {
    const v0 = clampPt(triSimplified[0]![0], triSimplified[0]![1]);
    const v1 = clampPt(triSimplified[1]![0], triSimplified[1]![1]);
    const v2 = clampPt(triSimplified[2]![0], triSimplified[2]![1]);
    return {
      kind: "triangle",
      strokes: [[v0, v1, v2, v0]],
    };
  }

  // 6. Rectangle: 4 corners or high rectangularity fillRatio (> 0.76)
  const rectSimplified = simplifyRdp(closed, Math.max(5, box.diag * 0.09));
  if (
    (rectSimplified.length === 5 && fillRatio >= 0.68) ||
    (fillRatio >= 0.8 && stdNr >= 0.12)
  ) {
    const tl = clampPt(box.minX, box.minY);
    const tr = clampPt(box.maxX, box.minY);
    const br = clampPt(box.maxX, box.maxY);
    const bl = clampPt(box.minX, box.maxY);
    return {
      kind: "rectangle",
      strokes: [[tl, tr, br, bl, tl]],
    };
  }

  return null;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Preset Postcard Vector Stamps (normalized in [-1..1] local coordinates)
 * ────────────────────────────────────────────────────────────────────────── */

export type PostcardStamp = {
  id: string;
  label: string;
  width: number;
  height: number;
  /** Local strokes in [0..1, 0..1] box coordinates. */
  build: (cx: number, cy: number) => SketchPoint[][];
};

export const POSTCARD_STAMPS: readonly PostcardStamp[] = [
  {
    id: "hi",
    label: "hi!",
    width: 66,
    height: 44,
    build: (cx, cy) => {
      const ox = cx - 30;
      const oy = cy - 20;
      return [
        // Cursive 'h' + 'i'
        [
          [ox + 4, oy + 34],
          [ox + 9, oy + 14],
          [ox + 12, oy + 4],
          [ox + 9, oy + 20],
          [ox + 7, oy + 34],
          [ox + 11, oy + 23],
          [ox + 18, oy + 19],
          [ox + 22, oy + 22],
          [ox + 21, oy + 32],
          [ox + 25, oy + 34],
          [ox + 31, oy + 27],
          [ox + 34, oy + 20],
          [ox + 33, oy + 32],
          [ox + 37, oy + 34],
          [ox + 42, oy + 30],
        ].map(([x, y]) => clampPt(x!, y!)),
        // 'i' dot
        [
          [ox + 34.5, oy + 12],
          [ox + 35.5, oy + 11.5],
        ].map(([x, y]) => clampPt(x!, y!)),
        // '!' stem
        [
          [ox + 52, oy + 8],
          [ox + 50, oy + 26],
        ].map(([x, y]) => clampPt(x!, y!)),
        // '!' dot
        [
          [ox + 49.5, oy + 33.5],
          [ox + 50.5, oy + 33.5],
        ].map(([x, y]) => clampPt(x!, y!)),
      ];
    },
  },
  {
    id: "heart",
    label: "heart",
    width: 48,
    height: 44,
    build: (cx, cy) => [makeHeartStroke(cx, cy, 44, 40)],
  },
  {
    id: "smile",
    label: "smile",
    width: 48,
    height: 48,
    build: (cx, cy) => {
      const r = 21;
      const mouth: SketchPoint[] = [];
      for (let i = 0; i <= 12; i++) {
        const a = 0.22 * Math.PI + (i / 12) * 0.56 * Math.PI;
        mouth.push(clampPt(cx + Math.cos(a) * 12, cy + 1 + Math.sin(a) * 10.5));
      }
      return [
        makeEllipseStroke(cx, cy, r, r, 28),
        [clampPt(cx - 7, cy - 6), clampPt(cx - 7, cy - 3.5)],
        [clampPt(cx + 7, cy - 6), clampPt(cx + 7, cy - 3.5)],
        mouth,
      ];
    },
  },
  {
    id: "router",
    label: "router",
    width: 66,
    height: 46,
    build: (cx, cy) => {
      // Cisco-style 3D puck router cylinder + 4 directional top arrows
      const rx = 28;
      const ry = 10.5;
      const topY = cy - 6;
      const botY = cy + 10;
      const topOval = makeEllipseStroke(cx, topY, rx, ry, 28);
      const botArc: SketchPoint[] = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI;
        botArc.push(clampPt(cx + Math.cos(a) * rx, botY + Math.sin(a) * ry));
      }
      return [
        topOval,
        [clampPt(cx - rx, topY), clampPt(cx - rx, botY)],
        [clampPt(cx + rx, topY), clampPt(cx + rx, botY)],
        botArc,
        // Inward/outward top arrows
        [clampPt(cx - 15, topY), clampPt(cx - 4, topY)],
        [
          clampPt(cx - 7, topY - 2.5),
          clampPt(cx - 4, topY),
          clampPt(cx - 7, topY + 2.5),
        ],
        [clampPt(cx + 15, topY), clampPt(cx + 4, topY)],
        [
          clampPt(cx + 7, topY - 2.5),
          clampPt(cx + 4, topY),
          clampPt(cx + 7, topY + 2.5),
        ],
        [clampPt(cx, topY - 2), clampPt(cx, topY - 7)],
        [clampPt(cx, topY + 2), clampPt(cx, topY + 7)],
      ];
    },
  },
  {
    id: "coffee",
    label: "coffee",
    width: 52,
    height: 50,
    build: (cx, cy) => {
      const topY = cy - 4;
      const botY = cy + 17;
      return [
        // Cup rim & body
        makeEllipseStroke(cx - 3, topY, 15, 4.2, 22),
        [
          clampPt(cx - 18, topY),
          clampPt(cx - 15, botY - 3),
          clampPt(cx - 9, botY),
          clampPt(cx + 3, botY),
          clampPt(cx + 9, botY - 3),
          clampPt(cx + 12, topY),
        ],
        // Handle
        [
          clampPt(cx + 12, topY + 3),
          clampPt(cx + 20, topY + 4),
          clampPt(cx + 20, topY + 12),
          clampPt(cx + 10.5, topY + 13),
        ],
        // Steam wisps
        [
          clampPt(cx - 8, topY - 7),
          clampPt(cx - 10, topY - 12),
          clampPt(cx - 7, topY - 17),
        ],
        [
          clampPt(cx + 1, topY - 7),
          clampPt(cx - 1, topY - 13),
          clampPt(cx + 2, topY - 18),
        ],
      ];
    },
  },
  {
    id: "peaks",
    label: "peaks",
    width: 84,
    height: 46,
    build: (cx, cy) => [
      // Twin Himalayan ridge line
      [
        clampPt(cx - 38, cy + 16),
        clampPt(cx - 18, cy - 10),
        clampPt(cx - 5, cy + 4),
        clampPt(cx + 11, cy - 16),
        clampPt(cx + 36, cy + 16),
      ],
      // Snow ridge shadow facet
      [
        clampPt(cx + 11, cy - 16),
        clampPt(cx + 7, cy - 3),
        clampPt(cx + 13, cy + 3),
      ],
      // Rising sun circle
      makeEllipseStroke(cx - 28, cy - 11, 5.5, 5.5, 18),
    ],
  },
  {
    id: "star",
    label: "star",
    width: 46,
    height: 46,
    build: (cx, cy) => [makeStarStroke(cx, cy, 20)],
  },
];

/**
 * Places a preset stamp in the clearest open spot on the canvas so tapping
 * several presets arranges them side-by-side instead of piling on one point.
 */
export function placeStampStrokes(
  stamp: PostcardStamp,
  existingStrokes: SketchPoint[][],
  w = SKETCH_WIDTH,
  h = SKETCH_HEIGHT
): SketchPoint[][] {
  const candidates: SketchPoint[] = [
    [w * 0.5, h * 0.48],
    [w * 0.24, h * 0.48],
    [w * 0.76, h * 0.48],
    [w * 0.37, h * 0.46],
    [w * 0.63, h * 0.46],
    [w * 0.18, h * 0.36],
    [w * 0.82, h * 0.36],
  ];

  if (existingStrokes.length === 0) {
    return stamp.build(w * 0.5, h * 0.48);
  }

  // Pick candidate center farthest from existing stroke points
  let bestCenter = candidates[0]!;
  let bestClearance = -1;

  for (const cand of candidates) {
    let minD = Infinity;
    for (const s of existingStrokes) {
      for (const pt of s) {
        const d = dist(cand, pt);
        if (d < minD) minD = d;
      }
    }
    if (minD > bestClearance) {
      bestClearance = minD;
      bestCenter = cand;
    }
  }

  return stamp.build(bestCenter[0], bestCenter[1]);
}
