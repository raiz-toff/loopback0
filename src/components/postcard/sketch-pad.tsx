"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptic";
import {
  MAX_SKETCH_POINTS,
  MAX_SKETCH_STROKES,
  SKETCH_HEIGHT,
  SKETCH_WIDTH,
  type SketchPoint,
} from "@/lib/postcard-sketch";
import {
  POSTCARD_STAMPS,
  findSnapTarget,
  placeStampStrokes,
  recognizeSmartShape,
  smoothAndSnapStroke,
  type PostcardStamp,
} from "@/lib/postcard-stamps";
import {
  playClickSound,
  playSyntheticTap,
} from "@/lib/soundcn/sound-engine";

export type SketchPadProps = {
  strokes: SketchPoint[][];
  onChange: (next: SketchPoint[][]) => void;
  onAttachDone?: () => void;
  disabled?: boolean;
  className?: string;
};

const HOLD_SNAP_MS = 340;
const STABILIZE_ALPHA = 0.56;

function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, pts: SketchPoint[]) {
  if (pts.length === 0) return;
  const first = pts[0]!;
  ctx.beginPath();
  if (pts.length === 1) {
    ctx.arc(first[0], first[1], 1.1, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.moveTo(first[0], first[1]);
  if (pts.length === 2) {
    ctx.lineTo(pts[1]![0], pts[1]![1]);
    ctx.stroke();
    return;
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const curr = pts[i]!;
    const next = pts[i + 1]!;
    const mx = (curr[0] + next[0]) / 2;
    const my = (curr[1] + next[1]) / 2;
    ctx.quadraticCurveTo(curr[0], curr[1], mx, my);
  }
  const last = pts[pts.length - 1]!;
  ctx.lineTo(last[0], last[1]);
  ctx.stroke();
}

/**
 * Studio handwriting & doodle canvas (`440 × 172` logical viewBox) with:
 * - High-frequency coalesced pointer sampling + EMA ink stabilization
 * - Magnetic endpoint snapping onto nearby stroke vertices
 * - QuickShape geometric recognition (hold 340ms or automatic shape assist)
 * - 1-tap vector preset stamps (`hi!`, `heart`, `smile`, `router`, `coffee`, `peaks`, `star`)
 */
export function SketchPad({
  strokes,
  onChange,
  onAttachDone,
  disabled = false,
  className,
}: SketchPadProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [smartShapes, setSmartShapes] = useState(true);
  const [snapToast, setSnapToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeStrokeRef = useRef<SketchPoint[] | null>(null);
  const holdSnappedRef = useRef<SketchPoint[][] | null>(null);
  const snapTargetRef = useRef<SketchPoint | null>(null);
  const stabilizerRef = useRef<SketchPoint | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Full snapshot undo stack so 1 undo removes an entire stamp OR reverts a shape snap back to freehand
  const undoStackRef = useRef<SketchPoint[][][]>([]);
  const strokesRef = useRef<SketchPoint[][]>(strokes);
  useEffect(() => {
    strokesRef.current = strokes;
    if (strokes.length === 0) {
      undoStackRef.current = [];
    }
  }, [strokes]);

  const showSnapNotice = useCallback((label: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setSnapToast(label);
    toastTimerRef.current = window.setTimeout(() => {
      setSnapToast(null);
    }, 1450);
  }, []);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const countTotalPoints = (list: SketchPoint[][]) =>
    list.reduce((acc, s) => acc + s.length, 0);

  const repaint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || SKETCH_WIDTH;
    const cssH = rect.height || SKETCH_HEIGHT;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetW = Math.max(1, Math.round(cssW * dpr));
    const targetH = Math.max(1, Math.round(cssH * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.scale(canvas.width / SKETCH_WIDTH, canvas.height / SKETCH_HEIGHT);
    const ink = isDark ? "rgba(250, 250, 250, 0.92)" : "rgba(24, 24, 27, 0.9)";
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.05;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const s of strokesRef.current) {
      drawStrokeOnCtx(ctx, s);
    }

    if (holdSnappedRef.current) {
      for (const s of holdSnappedRef.current) {
        drawStrokeOnCtx(ctx, s);
      }
    } else if (activeStrokeRef.current) {
      drawStrokeOnCtx(ctx, activeStrokeRef.current);
    }

    // Magnetic vertex attachment halo when near an existing endpoint
    if (snapTargetRef.current) {
      const [sx, sy] = snapTargetRef.current;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = isDark
        ? "rgba(250, 250, 250, 0.45)"
        : "rgba(24, 24, 27, 0.35)";
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [isDark]);

  useEffect(() => {
    repaint();
  }, [strokes, repaint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => repaint());
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [repaint]);

  const clientToLogical = (
    clientX: number,
    clientY: number,
    el: HTMLCanvasElement
  ): SketchPoint => {
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * SKETCH_WIDTH;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * SKETCH_HEIGHT;
    return [
      Math.round(Math.max(2, Math.min(SKETCH_WIDTH - 2, x)) * 2) / 2,
      Math.round(Math.max(2, Math.min(SKETCH_HEIGHT - 2, y)) * 2) / 2,
    ];
  };

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const armHoldSnapTimer = () => {
    clearHoldTimer();
    if (!smartShapes) return;

    holdTimerRef.current = window.setTimeout(() => {
      const cur = activeStrokeRef.current;
      if (!cur || cur.length < 5 || holdSnappedRef.current) return;
      const recognized = recognizeSmartShape(cur, true);
      if (recognized) {
        holdSnappedRef.current = recognized.strokes;
        snapTargetRef.current = null;
        playSyntheticTap(0.18);
        haptic(18);
        showSnapNotice(`snapped ${recognized.kind}`);
        repaint();
      }
    }, HOLD_SNAP_MS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || e.button > 0) return;
    if (strokesRef.current.length >= MAX_SKETCH_STROKES) return;
    if (countTotalPoints(strokesRef.current) >= MAX_SKETCH_POINTS) return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const rawPt = clientToLogical(e.clientX, e.clientY, e.currentTarget);
    const startSnap = findSnapTarget(rawPt, strokesRef.current, 8.5);
    const initialPt = startSnap ?? rawPt;

    stabilizerRef.current = initialPt;
    snapTargetRef.current = startSnap;
    holdSnappedRef.current = null;
    activeStrokeRef.current = [initialPt];
    repaint();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cur = activeStrokeRef.current;
    if (!cur || disabled) return;

    const el = e.currentTarget;
    const coalesced = e.nativeEvent.getCoalescedEvents?.();
    const events = coalesced && coalesced.length > 0 ? coalesced : [e.nativeEvent];

    let moved = false;
    for (const ev of events) {
      const target = clientToLogical(ev.clientX, ev.clientY, el);
      const prevStab = stabilizerRef.current ?? target;
      const sx =
        Math.round(
          (prevStab[0] + (target[0] - prevStab[0]) * STABILIZE_ALPHA) * 2
        ) / 2;
      const sy =
        Math.round(
          (prevStab[1] + (target[1] - prevStab[1]) * STABILIZE_ALPHA) * 2
        ) / 2;
      const stabilized: SketchPoint = [sx, sy];
      stabilizerRef.current = stabilized;

      const prev = cur[cur.length - 1]!;
      const d = Math.hypot(stabilized[0] - prev[0], stabilized[1] - prev[1]);
      if (d < 1.15) continue;
      if (countTotalPoints(strokesRef.current) + cur.length >= MAX_SKETCH_POINTS) {
        break;
      }

      // If the user resumes moving significantly after a hold-snap, release back to freehand
      if (holdSnappedRef.current && d > 5) {
        holdSnappedRef.current = null;
      }

      cur.push(stabilized);
      snapTargetRef.current = findSnapTarget(stabilized, strokesRef.current, 8.5);
      moved = true;
    }

    if (moved) {
      if (!holdSnappedRef.current) armHoldSnapTimer();
      repaint();
    }
  };

  const commitStroke = () => {
    clearHoldTimer();
    snapTargetRef.current = null;
    stabilizerRef.current = null;

    const rawCur = activeStrokeRef.current;
    const heldShape = holdSnappedRef.current;
    activeStrokeRef.current = null;
    holdSnappedRef.current = null;

    if (!rawCur || rawCur.length === 0) {
      repaint();
      return;
    }

    const baseStrokes = strokesRef.current;
    const smoothedFreehand = smoothAndSnapStroke(rawCur, baseStrokes);

    if (heldShape) {
      // Push pre-stroke AND freehand states so 1 Undo reverts the shape snap back to freehand!
      undoStackRef.current.push(baseStrokes);
      undoStackRef.current.push([...baseStrokes, smoothedFreehand]);
      onChange([...baseStrokes, ...heldShape]);
      return;
    }

    if (smartShapes) {
      const autoRecognized = recognizeSmartShape(smoothedFreehand, false);
      if (autoRecognized) {
        undoStackRef.current.push(baseStrokes);
        undoStackRef.current.push([...baseStrokes, smoothedFreehand]);
        playSyntheticTap(0.14);
        showSnapNotice(`snapped ${autoRecognized.kind}`);
        onChange([...baseStrokes, ...autoRecognized.strokes]);
        return;
      }
    }

    undoStackRef.current.push(baseStrokes);
    onChange([...baseStrokes, smoothedFreehand]);
  };

  const handleInsertStamp = (stamp: PostcardStamp) => {
    if (disabled) return;
    if (strokesRef.current.length + 10 > MAX_SKETCH_STROKES) return;
    void playClickSound({ volume: 0.35 });
    haptic(15);

    const base = strokesRef.current;
    const placed = placeStampStrokes(stamp, base);
    undoStackRef.current.push(base);
    onChange([...base, ...placed]);
  };

  const handleUndo = () => {
    if (disabled || strokes.length === 0) return;
    void playClickSound({ volume: 0.3 });
    const prev = undoStackRef.current.pop();
    if (prev) {
      onChange(prev);
    } else {
      onChange(strokes.slice(0, -1));
    }
  };

  const handleClear = () => {
    if (disabled || strokes.length === 0) return;
    void playClickSound({ volume: 0.3 });
    undoStackRef.current.push(strokes);
    onChange([]);
  };

  const hasStrokes = strokes.length > 0;

  return (
    <div
      className={cn(
        "relative select-none border-t border-border/60 bg-background/40",
        className
      )}
    >
      {/* Drawing stage */}
      <div className="relative">
        {!hasStrokes ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 px-6 text-center"
          >
            <span className="text-sm text-muted-foreground/45">
              draw a note or doodle, or tap a stamp below...
            </span>
            <span className="font-mono text-[10.5px] text-muted-foreground/35">
              pause at the end of a stroke to snap lines &amp; shapes
            </span>
          </div>
        ) : null}

        {/* Quiet QuickShape snap feedback pill */}
        {snapToast ? (
          <div
            role="status"
            className="pointer-events-none absolute top-2.5 left-2.5 z-20 inline-flex h-5 items-center rounded-sm bg-background/90 px-2 font-mono text-[10.5px] text-muted-foreground shadow-2xs ring-1 ring-foreground/10 backdrop-blur-xs"
          >
            {snapToast} · undo for raw
          </div>
        ) : null}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={commitStroke}
          onPointerCancel={commitStroke}
          aria-label="Handwritten postcard drawing canvas"
          style={{ aspectRatio: `${SKETCH_WIDTH} / ${SKETCH_HEIGHT}` }}
          className={cn(
            "relative z-10 block w-full touch-none",
            disabled ? "pointer-events-none opacity-60" : "cursor-crosshair"
          )}
        />
      </div>

      {/* Preset Stamps + Smart Shape & Attach Toolbar */}
      <div className="flex items-center justify-between gap-2 border-t border-border/50 bg-muted/15 px-2.5 py-1.5">
        {/* Horizontally scrollable preset stamp chips */}
        <div
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
          aria-label="Preset stamps"
        >
          {POSTCARD_STAMPS.map((stamp) => (
            <button
              key={stamp.id}
              type="button"
              disabled={disabled}
              onClick={() => handleInsertStamp(stamp)}
              className="inline-flex h-6 shrink-0 cursor-pointer items-center rounded-sm border border-border/70 bg-background/75 px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              title={`Add ${stamp.label} stamp`}
            >
              +{stamp.label}
            </button>
          ))}
        </div>

        {/* Right controls: Smart-shape assist, Undo, Clear, Attach/Done */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            aria-pressed={smartShapes}
            onClick={() => {
              void playClickSound({ volume: 0.3 });
              setSmartShapes((prev) => !prev);
            }}
            title={
              smartShapes
                ? "Smart shapes on (snaps lines, circles, boxes, hearts, stars)"
                : "Smart shapes off (raw freehand only)"
            }
            aria-label="Toggle smart shape recognition"
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1 rounded-sm px-1.5 font-mono text-[10.5px] transition-colors",
              smartShapes
                ? "bg-muted text-foreground ring-1 ring-border"
                : "text-muted-foreground/70 hover:bg-muted/60 hover:text-foreground"
            )}
          >
            <Sparkles className="size-2.5" />
            <span className="max-sm:hidden">snap</span>
          </button>

          {hasStrokes ? (
            <>
              <button
                type="button"
                disabled={disabled}
                onClick={handleUndo}
                title="Undo (reverts shape snap or last stroke)"
                aria-label="Undo"
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3" />
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={handleClear}
                title="Clear drawing"
                aria-label="Clear drawing"
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Trash2 className="size-3" />
              </button>

              {onAttachDone ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    void playClickSound({ volume: 0.35 });
                    onAttachDone();
                  }}
                  title="Attach card to message"
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-sm bg-foreground px-2 font-mono text-[10.5px] font-medium text-background transition-opacity hover:opacity-90"
                >
                  <Check className="size-2.5" />
                  <span>attach</span>
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
