import { describe, expect, it } from "vitest";
import { SKETCH_HEIGHT, SKETCH_WIDTH, type SketchPoint } from "./postcard-sketch";
import {
  POSTCARD_STAMPS,
  placeStampStrokes,
  recognizeSmartShape,
  smoothAndSnapStroke,
} from "./postcard-stamps";

describe("postcard smart shapes, snapping, and preset stamps", () => {
  it("snaps rough straight lines and levels near-horizontal strokes", () => {
    const roughLine: SketchPoint[] = [
      [40, 80],
      [85, 81.5],
      [130, 80.5],
      [180, 82],
      [230, 81],
    ];
    const res = recognizeSmartShape(roughLine);
    expect(res?.kind).toBe("line");
    expect(res?.strokes[0]).toHaveLength(2);
    // Levelled horizontal y
    expect(res?.strokes[0]?.[0]?.[1]).toBe(res?.strokes[0]?.[1]?.[1]);
  });

  it("recognizes hand-drawn circles", () => {
    const roughCircle: SketchPoint[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const wobble = (i % 2 === 0 ? 1.5 : -1.5);
      roughCircle.push([180 + Math.cos(a) * (36 + wobble), 86 + Math.sin(a) * (35 - wobble)]);
    }
    const res = recognizeSmartShape(roughCircle);
    expect(res?.kind).toBe("circle");
    expect(res?.strokes[0]!.length).toBeGreaterThan(20);
  });

  it("recognizes hand-drawn rectangles and triangles", () => {
    const roughRect: SketchPoint[] = [
      [60, 40],
      [100, 41],
      [150, 40],
      [151, 70],
      [150, 110],
      [105, 111],
      [60, 110],
      [59, 75],
      [61, 42],
    ];
    expect(recognizeSmartShape(roughRect)?.kind).toBe("rectangle");

    const roughTri: SketchPoint[] = [
      [150, 30],
      [175, 70],
      [200, 115],
      [150, 116],
      [100, 115],
      [125, 72],
      [149, 32],
    ];
    expect(recognizeSmartShape(roughTri)?.kind).toBe("triangle");
  });

  it("does not misclassify open cursive handwriting waves as closed shapes", () => {
    const cursiveWave: SketchPoint[] = [
      [30, 90],
      [45, 55],
      [55, 92],
      [72, 60],
      [86, 91],
      [105, 62],
      [122, 90],
    ];
    expect(recognizeSmartShape(cursiveWave)).toBeNull();
  });

  it("magnetically welds stroke endpoints onto nearby vertices", () => {
    const existing: SketchPoint[][] = [
      [
        [50, 50],
        [120, 50],
      ],
    ];
    const nextRaw: SketchPoint[] = [
      [124, 52], // within 8.5px of [120, 50]
      [124, 80],
      [124, 110],
    ];
    const snapped = smoothAndSnapStroke(nextRaw, existing);
    expect(snapped[0]).toEqual([120, 50]);
  });

  it("places all 7 preset stamps cleanly inside canvas bounds", () => {
    expect(POSTCARD_STAMPS.length).toBe(7);
    let acc: SketchPoint[][] = [];
    for (const stamp of POSTCARD_STAMPS) {
      const placed = placeStampStrokes(stamp, acc);
      expect(placed.length).toBeGreaterThan(0);
      for (const stroke of placed) {
        for (const [x, y] of stroke) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(SKETCH_WIDTH);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(SKETCH_HEIGHT);
        }
      }
      acc = [...acc, ...placed];
    }
  });
});
