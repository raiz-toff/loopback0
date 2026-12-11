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
  className?: string;
  "aria-label"?: string;
}

const DEG = Math.PI / 180;
const CHANNEL_HALF = 20;
const BOX_W = 1120;
const BOX_H = 168;
const CENTER_Y_FROM_TOP = 114;
const SUB_TICKS_PER_STEP = 4;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

/** Round SVG coordinates to 2 decimals so SSR (Node) and browser trig match identically. */
function r2(n: number) {
  return Math.round(n * 100) / 100;
}

function ArcStation({
  id,
  opt,
  idx,
  isVisuallyActive,
  isAriaSelected,
  radius,
  stepDeg,
  smoothIndex,
  onSelect,
}: {
  id: string;
  opt: ArcPickerOption;
  idx: number;
  isVisuallyActive: boolean;
  isAriaSelected: boolean;
  radius: number;
  stepDeg: number;
  smoothIndex: MotionValue<number>;
  onSelect: () => void;
}) {
  const stepRad = stepDeg * DEG;

  const x = useTransform(
    smoothIndex,
    (v) => Math.sin((idx - v) * stepRad) * radius,
  );
  const y = useTransform(
    smoothIndex,
    (v) => -(1 - Math.cos((idx - v) * stepRad)) * radius,
  );
  const rotate = useTransform(smoothIndex, (v) => -(idx - v) * stepDeg);

  // Smooth zero-cliff falloff out to d = 2.15
  const opacity = useTransform(smoothIndex, (v) => {
    const d = Math.abs(idx - v);
    if (d >= 2.15) return 0;
    const t = 1 - d / 2.15;
    return clamp(t * t * 1.15, 0, 1);
  });

  const scale = useTransform(smoothIndex, (v) =>
    Math.max(0.92, 1 - Math.abs(idx - v) * 0.045),
  );

  const pointerEvents = useTransform(smoothIndex, (v) =>
    Math.abs(idx - v) > 1.85 ? "none" : "auto",
  );

  return (
    <motion.button
      id={id}
      type="button"
      role="option"
      tabIndex={-1}
      aria-selected={isAriaSelected}
      onClick={onSelect}
      style={{
        left: "50%",
        top: `${CENTER_Y_FROM_TOP}px`,
        translateX: "-50%",
        translateY: "-50%",
        x,
        y,
        rotate,
        opacity,
        scale,
        pointerEvents,
      }}
      className={cn(
        "absolute inline-flex items-center gap-2 whitespace-nowrap px-3 py-1 font-mono text-xs outline-none transition-colors duration-150 will-change-transform",
        isVisuallyActive
          ? "z-20 font-medium text-foreground"
          : "z-10 cursor-pointer text-muted-foreground hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "text-[10px] tabular-nums transition-colors duration-150",
          isVisuallyActive ? "text-brand-orange" : "opacity-65",
        )}
      >
        {String(idx + 1).padStart(2, "0")}
      </span>
      <span>{opt.label}</span>
      {opt.meta && (
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {opt.meta}
        </span>
      )}
    </motion.button>
  );
}

export function ArcPicker({
  options,
  value,
  onValueChange,
  radius: baseRadius = 740,
  className,
  "aria-label": ariaLabel = "Roadmap section track",
}: ArcPickerProps) {
  const uid = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(BOX_W);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep neighboring labels visible on narrow / tiled viewports
  const radius =
    containerWidth < 640 ? Math.max(480, containerWidth * 0.85) : baseRadius;
  const stepDeg = containerWidth < 640 ? 22 : 24;
  const stepRad = stepDeg * DEG;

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

  // Switch active station highlight right as it crosses the center reticle
  const [visualIndex, setVisualIndex] = useState(activeIndex);
  useMotionValueEvent(smoothIndex, "change", (latest) => {
    const nearest = clamp(Math.round(latest), 0, maxIndex);
    setVisualIndex((prev) => (prev !== nearest ? nearest : prev));
  });

  // Rotate the physical dial ticks in sync with station motion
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

    // Lazy capture: do NOT call setPointerCapture yet so native button clicks survive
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
      const instantV = (e.clientX - drag.lastX) / dt; // px/ms
      drag.velocity = drag.velocity * 0.35 + instantV * 0.65;
      drag.lastX = e.clientX;
      drag.lastTime = now;
    }

    const pxPerStep = radius * Math.sin(stepRad);
    const nextRaw = drag.startVal - dx / pxPerStep;

    // Rubber-band resistance past boundaries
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
      const pxPerStep = radius * Math.sin(stepRad);
      const velocityOffset = clamp(-(vx * 165) / pxPerStep, -1.6, 1.6);
      selectIndex(Math.round(rawIndex.get() + velocityOffset));
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!isHorizontal && !e.shiftKey) return; // Don't hijack normal vertical page scrolling

    e.preventDefault();
    const delta = isHorizontal ? e.deltaX : e.deltaY;

    if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current);
    wheelIdleTimerRef.current = setTimeout(() => {
      wheelAccumRef.current = 0;
      wheelSteppedInGestureRef.current = false;
    }, 140);

    // Prevent trackpad inertia tail from firing multiple unwanted steps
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

  const cx = BOX_W / 2;
  const cy = CENTER_Y_FROM_TOP - radius;
  const rOut = radius + CHANNEL_HALF;
  const rIn = radius - CHANNEL_HALF;

  const arcSpanDeg = 56;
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

  // Unified CSS mask fades BOTH the SVG track and rotated HTML text labels cleanly
  const stageMask =
    "linear-gradient(to bottom, transparent 0%, black 22%, black 100%)";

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
      {/* Masked stage: covers both SVG track + HTML buttons so top edges never clip hard */}
      <div
        className="relative h-full w-full"
        style={{
          maskImage: stageMask,
          WebkitMaskImage: stageMask,
        }}
      >
        <svg
          aria-hidden="true"
          width={BOX_W}
          height={BOX_H}
          viewBox={`0 0 ${BOX_W} ${BOX_H}`}
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
        >
          <path d={ribbonPath} className="fill-muted/30" />

          {/* Rotating radial scale ticks */}
          <motion.g style={{ rotate: dialRotate }}>
            {/* Invisible concentric circle guarantees fill-box 50% 50% center === (cx, cy) */}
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
            className="text-border"
          />
          <path
            d={innerWallPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-border"
          />
        </svg>

        {/* Fixed HUD reticle with top/bottom datum notches */}
        <div
          aria-hidden="true"
          style={{ top: `${CENTER_Y_FROM_TOP}px` }}
          className="pointer-events-none absolute left-1/2 z-10 h-10 w-[248px] -translate-x-1/2 -translate-y-1/2 rounded-sm border border-brand-orange bg-background shadow-xs sm:w-[264px]"
        >
          <span className="absolute -top-1.5 left-1/2 h-1.5 w-px -translate-x-1/2 bg-brand-orange" />
          <span className="absolute -bottom-1.5 left-1/2 h-1.5 w-px -translate-x-1/2 bg-brand-orange" />
        </div>

        {/* Station buttons */}
        <div className="relative h-full w-full">
          {options.map((opt, idx) => (
            <ArcStation
              key={opt.value}
              id={`${uid}-station-${idx}`}
              opt={opt}
              idx={idx}
              isVisuallyActive={idx === visualIndex}
              isAriaSelected={idx === activeIndex}
              radius={radius}
              stepDeg={stepDeg}
              smoothIndex={smoothIndex}
              onSelect={() => selectIndex(idx)}
            />
          ))}
        </div>
      </div>

      {/* Stepper controls */}
      <div
        data-dial-control
        className="absolute right-0 bottom-0 left-0 z-30 flex items-center justify-center gap-3 pb-1"
      >
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => selectIndex(activeIndex - 1)}
          aria-label="Previous section"
          className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-line bg-background text-muted-foreground transition-colors hover:border-border hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
        >
          <ChevronLeft className="h-3 w-3" />
        </button>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {options.map((opt, idx) => (
            <button
              key={opt.value}
              type="button"
              tabIndex={-1}
              onClick={() => selectIndex(idx)}
              className={cn(
                "h-1 rounded-xs transition-all duration-200",
                idx === activeIndex
                  ? "w-5 bg-brand-orange"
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
          className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-line bg-background text-muted-foreground transition-colors hover:border-border hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
        >
          <ChevronRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
