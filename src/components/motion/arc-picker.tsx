"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface ArcPickerOption {
  value: string;
  label: string;
  meta?: string;
}

export interface ArcPickerProps {
  options: ArcPickerOption[];
  value: string;
  onValueChange: (value: string) => void;
  radius?: number;
  /** Compute radius from container width so the lower outer curve meets the top-left and top-right corners (0,0) and (W,0). */
  fitCorners?: boolean;
  className?: string;
  "aria-label"?: string;
}

const DEG = Math.PI / 180;
const CHANNEL_HALF = 21;
const BOX_W = 1120;
const BOX_H = 145;
const CENTER_Y_FROM_TOP = 76;
const SUB_TICKS_PER_STEP = 4;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

/** Round SVG coordinates to 2 decimals so SSR (Node) and browser trig match identically. */
function r2(n: number) {
  return Math.round(n * 100) / 100;
}

function WheelStation({
  id,
  trackId,
  opt,
  idx,
  isVisuallyActive,
  isAriaSelected,
  cx,
  cy,
  rOut,
  stepDeg,
  smoothIndex,
  onSelect,
}: {
  id: string;
  trackId: string;
  opt: ArcPickerOption;
  idx: number;
  isVisuallyActive: boolean;
  isAriaSelected: boolean;
  cx: number;
  cy: number;
  rOut: number;
  stepDeg: number;
  smoothIndex: MotionValue<number>;
  onSelect: () => void;
}) {
  // Rigid rotation around the circle's true center (cx, cy): zero letter distortion, zero snake wave.
  const rotate = useTransform(smoothIndex, (v) => -(idx - v) * stepDeg);

  const opacity = useTransform(smoothIndex, (v) => {
    const d = Math.abs(idx - v);
    if (d >= 2.35) return 0;
    const t = 1 - d / 2.35;
    return clamp(Math.pow(t, 1.35) * 1.05, 0, 1);
  });

  const pointerEvents = useTransform(smoothIndex, (v) =>
    Math.abs(idx - v) > 1.85 ? "none" : "auto",
  );

  return (
    <motion.g style={{ rotate, opacity, pointerEvents }}>
      {/* Invisible concentric circle guarantees fill-box 50% 50% center === (cx, cy) */}
      <circle cx={cx} cy={cy} r={rOut} fill="none" pointerEvents="none" />
      <text
        id={id}
        role="option"
        aria-selected={isAriaSelected}
        onClick={onSelect}
        dy="0.36em"
        textAnchor="middle"
        style={{
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
        }}
        className={cn(
          "text-[13.5px] sm:text-sm transition-colors duration-150 select-none",
          isVisuallyActive
            ? "fill-foreground font-medium"
            : "cursor-pointer fill-muted-foreground hover:fill-foreground",
        )}
      >
        <textPath href={`#${trackId}`} startOffset="50%">
          <tspan
            className={cn(
              "text-[11.5px] tabular-nums transition-colors duration-150",
              isVisuallyActive
                ? "fill-brand-orange"
                : "fill-muted-foreground opacity-65",
            )}
          >
            {String(idx + 1).padStart(2, "0")}
          </tspan>
          <tspan>
            {"\u00A0\u00A0"}
            {opt.label}
          </tspan>
          {opt.meta ? (
            <tspan className="fill-muted-foreground text-[11.5px] tabular-nums">
              {"\u00A0\u00A0"}
              {opt.meta}
            </tspan>
          ) : null}
        </textPath>
      </text>
    </motion.g>
  );
}

export function ArcPicker({
  options,
  value,
  onValueChange,
  radius: baseRadius = 740,
  fitCorners = false,
  className,
  "aria-label": ariaLabel = "Roadmap section track",
}: ArcPickerProps) {
  const uid = useId().replace(/:/g, "");
  const trackId = `${uid}-circle-track`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(fitCorners ? 766 : BOX_W);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerWidth(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Sagitta from y = 0 down to the lowest point of the outer (lower) curve:
  // h = CENTER_Y_FROM_TOP + CHANNEL_HALF. Solving (W/2)^2 + (rOut - h)^2 = rOut^2
  // places the outer curve's y = 0 endpoints right at (0, 0) and (W, 0).
  const h = CENTER_Y_FROM_TOP + CHANNEL_HALF;
  const cornerRadiusOut =
    ((containerWidth / 2) * (containerWidth / 2) + h * h) / (2 * h);
  const radius = fitCorners
    ? Math.min(1050, Math.max(500, cornerRadiusOut - CHANNEL_HALF))
    : containerWidth < 640
      ? Math.max(500, containerWidth * 0.85)
      : baseRadius;

  // Ensure ~340px of arc separation between station centers so even the widest
  // neighboring label ("03 Homelab & Infrastructure 12/12", half-width ~139px)
  // sits >50px clear outside the ±148px curved orange reticle window.
  const minStepDeg = (340 / radius) / DEG;
  const stepDeg = fitCorners
    ? Math.max(33, Math.min(72, minStepDeg))
    : containerWidth < 640
      ? Math.max(28, minStepDeg)
      : Math.max(28, minStepDeg);
  const stepRad = stepDeg * DEG;
  const stepArcPx = radius * stepRad;

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const maxIndex = Math.max(0, options.length - 1);

  const rawIndex = useMotionValue(activeIndex);
  const smoothIndex = useSpring(rawIndex, {
    stiffness: 280,
    damping: 32,
    mass: 0.8,
  });

  const [visualIndex, setVisualIndex] = useState(activeIndex);
  useMotionValueEvent(smoothIndex, "change", (latest) => {
    const nearest = clamp(Math.round(latest), 0, maxIndex);
    setVisualIndex((prev) => (prev !== nearest ? nearest : prev));
  });

  // Radial dial ticks rotate in lockstep around (cx, cy)
  const dialRotate = useTransform(smoothIndex, (v) => v * stepDeg);

  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    id: number;
    originX: number;
    startVal: number;
    moved: boolean;
    captured: boolean;
    lastX: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  const wheelAccumRef = useRef(0);
  const wheelIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelSteppedInGestureRef = useRef(false);

  useEffect(() => {
    if (!dragRef.current) {
      rawIndex.set(activeIndex);
    }
  }, [activeIndex, rawIndex]);

  const selectIndex = useCallback(
    (nextIdx: number) => {
      const clamped = clamp(nextIdx, 0, maxIndex);
      rawIndex.set(clamped);
      const next = options[clamped];
      if (next && next.value !== value) {
        onValueChange(next.value);
      }
    },
    [maxIndex, options, value, onValueChange, rawIndex],
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-dial-control]")) return;

    dragRef.current = {
      id: e.pointerId,
      originX: e.clientX,
      startVal: smoothIndex.get(),
      moved: false,
      captured: false,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;

    const dx = e.clientX - drag.originX;
    if (!drag.captured && Math.abs(dx) > 5) {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.captured = true;
      drag.moved = true;
      setIsDragging(true);
    }

    if (!drag.moved) return;

    const now = performance.now();
    const dt = now - drag.lastTime;
    if (dt > 0) {
      const instantV = (e.clientX - drag.lastX) / dt;
      drag.velocity = drag.velocity * 0.35 + instantV * 0.65;
      drag.lastX = e.clientX;
      drag.lastTime = now;
    }

    const nextRaw = drag.startVal - dx / stepArcPx;

    if (nextRaw < 0) {
      rawIndex.set(nextRaw * 0.22);
    } else if (nextRaw > maxIndex) {
      rawIndex.set(maxIndex + (nextRaw - maxIndex) * 0.22);
    } else {
      rawIndex.set(nextRaw);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    if (drag.captured) setIsDragging(false);

    if (drag.moved) {
      const isStale = performance.now() - drag.lastTime > 60;
      const vx = isStale ? 0 : drag.velocity;
      const velocityOffset = clamp(-(vx * 165) / stepArcPx, -1.6, 1.6);
      selectIndex(Math.round(rawIndex.get() + velocityOffset));
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!isHorizontal && !e.shiftKey) return;

    e.preventDefault();
    const delta = isHorizontal ? e.deltaX : e.deltaY;

    if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current);
    wheelIdleTimerRef.current = setTimeout(() => {
      wheelAccumRef.current = 0;
      wheelSteppedInGestureRef.current = false;
    }, 140);

    if (wheelSteppedInGestureRef.current) return;

    wheelAccumRef.current += delta;
    if (Math.abs(wheelAccumRef.current) >= 36) {
      const dir = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      wheelSteppedInGestureRef.current = true;
      selectIndex(activeIndex + dir);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      selectIndex(activeIndex + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      selectIndex(activeIndex - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIndex(maxIndex);
    }
  };

  const svgWidth = Math.max(BOX_W, Math.ceil(containerWidth) + 40);
  const cx = svgWidth / 2;
  const cy = CENTER_Y_FROM_TOP - radius;
  const rOut = radius + CHANNEL_HALF;
  const rIn = radius - CHANNEL_HALF;

  const cornerSpanDeg = Math.acos(clamp((rOut - h) / rOut, -0.99, 0.99)) / DEG;
  const arcSpanDeg = fitCorners ? Math.max(56, cornerSpanDeg + 4) : 56;
  const a1 = (90 - arcSpanDeg) * DEG;
  const a2 = (90 + arcSpanDeg) * DEG;

  const ox1 = r2(cx + Math.cos(a1) * rOut);
  const oy1 = r2(cy + Math.sin(a1) * rOut);
  const ox2 = r2(cx + Math.cos(a2) * rOut);
  const oy2 = r2(cy + Math.sin(a2) * rOut);

  const ix1 = r2(cx + Math.cos(a1) * rIn);
  const iy1 = r2(cy + Math.sin(a1) * rIn);
  const ix2 = r2(cx + Math.cos(a2) * rIn);
  const iy2 = r2(cy + Math.sin(a2) * rIn);

  const ribbonPath = [
    `M ${ox1} ${oy1}`,
    `A ${rOut} ${rOut} 0 0 1 ${ox2} ${oy2}`,
    `L ${ix2} ${iy2}`,
    `A ${rIn} ${rIn} 0 0 0 ${ix1} ${iy1}`,
    "Z",
  ].join(" ");

  const outerWallPath = `M ${ox1} ${oy1} A ${rOut} ${rOut} 0 0 1 ${ox2} ${oy2}`;
  const innerWallPath = `M ${ix1} ${iy1} A ${rIn} ${rIn} 0 0 1 ${ix2} ${iy2}`;

  // Pure circular centerline arc (left -> right, counter-clockwise around (cx, cy))
  const textSpanRad = 82 * DEG;
  const taLeft = Math.PI / 2 + textSpanRad;
  const taRight = Math.PI / 2 - textSpanRad;
  const tx1 = r2(cx + Math.cos(taLeft) * radius);
  const ty1 = r2(cy + Math.sin(taLeft) * radius);
  const tx2 = r2(cx + Math.cos(taRight) * radius);
  const ty2 = r2(cy + Math.sin(taRight) * radius);
  const pureCircleTextPath = `M ${tx1} ${ty1} A ${r2(radius)} ${r2(radius)} 0 0 0 ${tx2} ${ty2}`;

  // Curved HUD reticle arc window matching the exact concentric channel (rIn..rOut)
  const reticleArcLen = containerWidth < 640 ? 284 : 296;
  const reticleHalfRad = Math.min(48 * DEG, reticleArcLen / 2 / radius);
  const raRight = Math.PI / 2 - reticleHalfRad;
  const raLeft = Math.PI / 2 + reticleHalfRad;
  const rox1 = r2(cx + Math.cos(raRight) * rOut);
  const roy1 = r2(cy + Math.sin(raRight) * rOut);
  const rox2 = r2(cx + Math.cos(raLeft) * rOut);
  const roy2 = r2(cy + Math.sin(raLeft) * rOut);
  const rix1 = r2(cx + Math.cos(raRight) * rIn);
  const riy1 = r2(cy + Math.sin(raRight) * rIn);
  const rix2 = r2(cx + Math.cos(raLeft) * rIn);
  const riy2 = r2(cy + Math.sin(raLeft) * rIn);
  const reticlePath = [
    `M ${rox1} ${roy1}`,
    `A ${r2(rOut)} ${r2(rOut)} 0 0 1 ${rox2} ${roy2}`,
    `L ${rix2} ${riy2}`,
    `A ${r2(rIn)} ${r2(rIn)} 0 0 0 ${rix1} ${riy1}`,
    "Z",
  ].join(" ");

  // Build radial dial ticks locked to station angles
  const ticks = useMemo(() => {
    const items: {
      key: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      major: boolean;
    }[] = [];
    const minSub = -3 * SUB_TICKS_PER_STEP;
    const maxSub = (options.length + 2) * SUB_TICKS_PER_STEP;

    for (let s = minSub; s <= maxSub; s++) {
      const major = s % SUB_TICKS_PER_STEP === 0;
      const angleFromBottom = -(s / SUB_TICKS_PER_STEP) * stepRad;
      const svgAngle = Math.PI / 2 - angleFromBottom;
      const cos = Math.cos(svgAngle);
      const sin = Math.sin(svgAngle);
      const tickLen = major ? 5 : 3;

      items.push({
        key: s,
        major,
        x1: r2(cx + cos * (rOut - tickLen)),
        y1: r2(cy + sin * (rOut - tickLen)),
        x2: r2(cx + cos * rOut),
        y2: r2(cy + sin * rOut),
      });
    }
    return items;
  }, [options.length, stepRad, cx, cy, rOut]);

  const canPrev = activeIndex > 0;
  const canNext = activeIndex < maxIndex;
  const activeOptionId = `${uid}-station-${activeIndex}`;

  const stageMask =
    "linear-gradient(to bottom, transparent 0%, black 12%, black 100%)";
  const textMask =
    "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)";

  return (
    <div
      ref={containerRef}
      role="listbox"
      aria-label={ariaLabel}
      aria-activedescendant={activeOptionId}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={cn(
        "relative w-full touch-pan-y select-none overflow-hidden outline-none focus-visible:ring-1 focus-visible:ring-brand-orange/40",
        isDragging ? "cursor-grabbing" : "cursor-grab",
        className,
      )}
      style={{ height: `${BOX_H}px` }}
    >
      <div
        className="relative h-full w-full"
        style={
          fitCorners
            ? undefined
            : {
                maskImage: stageMask,
                WebkitMaskImage: stageMask,
              }
        }
      >
        {/* Back layer: curved track ribbon, ticks, walls, and concentric curved orange reticle */}
        <svg
          aria-hidden="true"
          width={svgWidth}
          height={BOX_H}
          viewBox={`0 0 ${svgWidth} ${BOX_H}`}
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
        >
          <path d={ribbonPath} className="fill-muted/70 dark:fill-muted/35" />

          <motion.g style={{ rotate: dialRotate }}>
            <circle cx={cx} cy={cy} r={rOut} fill="none" />
            {ticks.map((t) => (
              <line
                key={t.key}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="currentColor"
                strokeWidth={t.major ? "1" : "0.75"}
                className={t.major ? "text-border" : "text-border/50"}
              />
            ))}
          </motion.g>

          <path
            d={outerWallPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-foreground/15 dark:text-border"
          />
          <path
            d={innerWallPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-foreground/15 dark:text-border"
          />

          {/* Curved HUD reticle window concentric with the track + top/bottom datum notches */}
          <path
            d={reticlePath}
            strokeLinejoin="round"
            strokeWidth="1.2"
            className="fill-background stroke-brand-orange"
          />
          <line
            x1={cx}
            y1={CENTER_Y_FROM_TOP - CHANNEL_HALF - 6}
            x2={cx}
            y2={CENTER_Y_FROM_TOP - CHANNEL_HALF}
            strokeWidth="1.2"
            className="stroke-brand-orange"
          />
          <line
            x1={cx}
            y1={CENTER_Y_FROM_TOP + CHANNEL_HALF}
            x2={cx}
            y2={CENTER_Y_FROM_TOP + CHANNEL_HALF + 6}
            strokeWidth="1.2"
            className="stroke-brand-orange"
          />
        </svg>

        {/* Front layer (z-20): Rigidly-rotating wheel stations engraved along the pure circle */}
        <div
          className="pointer-events-none relative z-20 h-full w-full"
          style={{
            maskImage: textMask,
            WebkitMaskImage: textMask,
          }}
        >
          <svg
            width={svgWidth}
            height={BOX_H}
            viewBox={`0 0 ${svgWidth} ${BOX_H}`}
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
          >
            <defs>
              <path id={trackId} d={pureCircleTextPath} />
            </defs>
            {options.map((opt, idx) => (
              <WheelStation
                key={opt.value}
                id={`${uid}-station-${idx}`}
                trackId={trackId}
                opt={opt}
                idx={idx}
                isVisuallyActive={idx === visualIndex}
                isAriaSelected={idx === activeIndex}
                cx={cx}
                cy={cy}
                rOut={rOut}
                stepDeg={stepDeg}
                smoothIndex={smoothIndex}
                onSelect={() => selectIndex(idx)}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Stepper controls */}
      <div
        data-dial-control
        className="absolute right-0 bottom-0 left-0 z-30 flex items-center justify-center gap-3.5 pb-1"
      >
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => selectIndex(activeIndex - 1)}
          aria-label="Previous section"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border bg-background text-foreground/80 transition-[border-color,background-color,color,transform,opacity] duration-150 hover:border-foreground/40 hover:bg-muted/60 hover:text-foreground active:scale-[0.96] disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} />
        </button>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {options.map((opt, idx) => (
            <button
              key={opt.value}
              type="button"
              tabIndex={-1}
              onClick={() => selectIndex(idx)}
              className={cn(
                "h-1.5 cursor-pointer rounded-xs transition-all duration-200",
                idx === activeIndex
                  ? "w-6 bg-brand-orange"
                  : "w-1.5 bg-border hover:bg-muted-foreground",
              )}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => selectIndex(activeIndex + 1)}
          aria-label="Next section"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border bg-background text-foreground/80 transition-[border-color,background-color,color,transform,opacity] duration-150 hover:border-foreground/40 hover:bg-muted/60 hover:text-foreground active:scale-[0.96] disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
