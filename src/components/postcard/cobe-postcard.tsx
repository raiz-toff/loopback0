"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { PencilLine, X } from "lucide-react";
import { useTheme } from "next-themes";
import {
  geoDistance,
  geoInterpolate,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import landAtlas from "world-atlas/land-110m.json";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptic";
import {
  playClickSound,
  playSilkyChime,
  playSyntheticTap,
} from "@/lib/soundcn/sound-engine";
import {
  SKETCH_HEIGHT,
  SKETCH_WIDTH,
  sketchToSvgPath,
  type SketchPoint,
} from "@/lib/postcard-sketch";
import { SketchPad } from "./sketch-pad";
import {
  findSubseaRoute,
  interpolateGeoPoint,
  type PacketRoute,
} from "./subsea-graph";
import {
  TORONTO,
  guessOriginFromTimezone,
  resolveOrigin,
  type GeoPoint,
} from "./world-mask";

type Phase = "idle" | "focusing" | "routing" | "landed";
export type GlobeLandStyle = "outline" | "solid";

const STAGE_PX = 288;
const GLOBE_CX = STAGE_PX / 2;
const GLOBE_CY = 146;
const GLOBE_RADIUS = 106;
const ROUTE_RING_RADIUS = 121;
const DEFAULT_ROT_PHI = -20; // Tilts North Pole 20° toward viewer

// Concentric 260° clockwise upper arc (140° -> 270° top crest -> 40°) matching the globe's circle
const ARC_START_RAD = (140 * Math.PI) / 180;
const ARC_END_RAD = (40 * Math.PI) / 180;
const ROUTE_ARC_D = [
  "M",
  (GLOBE_CX + ROUTE_RING_RADIUS * Math.cos(ARC_START_RAD)).toFixed(2),
  (GLOBE_CY + ROUTE_RING_RADIUS * Math.sin(ARC_START_RAD)).toFixed(2),
  "A",
  ROUTE_RING_RADIUS,
  ROUTE_RING_RADIUS,
  "0 1 1",
  (GLOBE_CX + ROUTE_RING_RADIUS * Math.cos(ARC_END_RAD)).toFixed(2),
  (GLOBE_CY + ROUTE_RING_RADIUS * Math.sin(ARC_END_RAD)).toFixed(2),
].join(" ");

// Decode Natural Earth 110m unified continent polygons once at module load
const topo = landAtlas as unknown as Topology<{
  land: GeometryCollection;
}>;
const LAND_FEATURE = feature(topo, topo.objects.land);

const PALETTE = {
  light: {
    sphereFillOutline: "#fafafa",
    sphereFillSolid: "#f5f5f5",
    sphereRim: "#e5e5e5",
    landFill: "#eaeaea",
    landStrokeOutline: "#8a8a8a",
    landStrokeSolid: "#cfcfcf",
    nodeRingBg: "#fafafa",
    packet: "#171717",
    packetHalo: "rgba(23, 23, 23, 0.16)",
    cable: "#525252",
    landed: "#171717",
    landedHalo: "rgba(23, 23, 23, 0.15)",
    neutralPin: "#525252",
  },
  dark: {
    sphereFillOutline: "#121212",
    sphereFillSolid: "#171717",
    sphereRim: "#2a2a2a",
    landFill: "#222222",
    landStrokeOutline: "#6b6b6b",
    landStrokeSolid: "#3a3a3a",
    nodeRingBg: "#121212",
    packet: "#fafafa",
    packetHalo: "rgba(250, 250, 250, 0.2)",
    cable: "#a3a3a3",
    landed: "#fafafa",
    landedHalo: "rgba(250, 250, 250, 0.18)",
    neutralPin: "#a3a3a3",
  },
} as const;

function shortestDegDelta(fromDeg: number, toDeg: number): number {
  return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
}

/** Keeps any latitude framed cleanly in the upper-middle visible hemisphere above the input bar. */
function latitudeToRotPhi(lat: number): number {
  const targetCenterLat = Math.max(-32, Math.min(48, lat * 0.78 - 6));
  return -targetCenterLat;
}

function easeInOutCubic(p: number): number {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

type TimedHop = {
  startNorm: number;
  endNorm: number;
  visibleIdx: number;
};

function buildHopSchedule(route: PacketRoute): {
  durationMs: number;
  schedule: TimedHop[];
} {
  if (route.isLocal || route.hops.length === 0) {
    return {
      durationMs: 750,
      schedule: [{ startNorm: 0, endNorm: 1, visibleIdx: 0 }],
    };
  }

  const weights = route.hops.map((h) => Math.max(220, Math.pow(h.km, 0.65) * 8));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

  let visCounter = 0;
  let cursor = 0;
  const schedule: TimedHop[] = route.hops.map((hop, idx) => {
    const span = weights[idx]! / totalWeight;
    const item: TimedHop = {
      startNorm: cursor,
      endNorm: idx === route.hops.length - 1 ? 1 : cursor + span,
      visibleIdx: visCounter,
    };
    cursor += span;
    if (!hop.to.waypoint || idx === route.hops.length - 1) {
      visCounter++;
    }
    return item;
  });

  const durationMs = Math.max(
    1450,
    Math.min(2500, 880 + route.hops.length * 235)
  );
  return { durationMs, schedule };
}

export type CobePostcardProps = {
  initialMessage?: string;
  initialFrom?: string;
  autoDetectOrigin?: boolean;
  landStyle?: GlobeLandStyle;
};

export function CobePostcard({
  initialMessage = "",
  initialFrom = "",
  autoDetectOrigin = true,
  landStyle = "outline",
}: CobePostcardProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [message, setMessage] = useState(initialMessage);
  const [from, setFrom] = useState(initialFrom);
  const [detectedPoint, setDetectedPoint] = useState<GeoPoint | null>(null);
  const [editingFrom, setEditingFrom] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [showSketch, setShowSketch] = useState(false);
  const [strokes, setStrokes] = useState<SketchPoint[][]>([]);
  const [wantReply, setWantReply] = useState(false);
  const [replyTo, setReplyTo] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [activeRoute, setActiveRoute] = useState<PacketRoute | null>(null);
  const [reachedVisibleIdx, setReachedVisibleIdx] = useState(0);
  const [pinPos, setPinPos] = useState<{
    leftPct: number;
    topPct: number;
    visible: boolean;
  }>({ leftPct: 50, topPct: 34, visible: true });

  const rawId = useId();
  const arcPathId = `globe-route-arc-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const sketchDrawerId = `postcard-sketch-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const replyDrawerId = `postcard-reply-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoDetectOrigin || initialFrom) return;
    let cancelled = false;
    const tzGuess = guessOriginFromTimezone();

    void (async () => {
      try {
        const res = await fetch("/api/geo", { cache: "no-store" });
        if (!res.ok) throw new Error("geo unavailable");
        const data = (await res.json()) as
          | { detected: false }
          | {
              detected: true;
              city: string;
              country: string;
              lat: number;
              lon: number;
            };
        if (cancelled) return;
        if (data.detected) {
          const edgePoint: GeoPoint = {
            label: data.city,
            code: data.country || "SRC",
            lat: data.lat,
            lon: data.lon,
          };
          setDetectedPoint(edgePoint);
          setFrom((prev) => prev || data.city);
          return;
        }
      } catch {
        // Fall back to local IANA timezone
      }
      if (!cancelled && tzGuess) {
        setDetectedPoint(tzGuess);
        setFrom((prev) => prev || tzGuess.label);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [autoDetectOrigin, initialFrom]);

  const animRef = useRef<{
    // d3-geo rotation in degrees: [-centerLon, -centerLat]
    rotLambda: number;
    rotPhi: number;
    velocity: number;
    dragging: boolean;
    lastX: number;
    phase: Phase;
    route: PacketRoute | null;
    schedule: TimedHop[];
    focusStart: number;
    focusDuration: number;
    focusFromLambda: number;
    focusDeltaLambda: number;
    focusFromPhi: number;
    focusTargetPhi: number;
    routeStart: number;
    routeDuration: number;
    lastHopTick: number;
    lastVisIdx: number;
    lastProjectedKey: string;
    userSpunAfterLanding: boolean;
  }>({
    rotLambda: 50, // Frames North Atlantic & Eastern Americas initially
    rotPhi: DEFAULT_ROT_PHI,
    velocity: 0,
    dragging: false,
    lastX: 0,
    phase: "idle",
    route: null,
    schedule: [],
    focusStart: 0,
    focusDuration: 520,
    focusFromLambda: 50,
    focusDeltaLambda: 0,
    focusFromPhi: DEFAULT_ROT_PHI,
    focusTargetPhi: DEFAULT_ROT_PHI,
    routeStart: 0,
    routeDuration: 1800,
    lastHopTick: -1,
    lastVisIdx: 0,
    lastProjectedKey: "",
    userSpunAfterLanding: false,
  });

  const styleRef = useRef<{ isDark: boolean; landStyle: GlobeLandStyle }>({
    isDark,
    landStyle,
  });
  useEffect(() => {
    styleRef.current = { isDark, landStyle };
  }, [isDark, landStyle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = STAGE_PX * dpr;
    canvas.height = STAGE_PX * dpr;

    const cx = GLOBE_CX;
    const cy = GLOBE_CY;

    const projection = geoOrthographic()
      .scale(GLOBE_RADIUS)
      .translate([cx, cy])
      .clipAngle(90)
      .precision(0.4);

    const pathGen = geoPath(projection, ctx);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const isFrontVisible = (
      lon: number,
      lat: number,
      centerLon: number,
      centerLat: number
    ) => geoDistance([lon, lat], [centerLon, centerLat]) < Math.PI / 2 - 0.02;

    const drawDot = (
      lon: number,
      lat: number,
      radius: number,
      fill: string,
      ringBg: string,
      halo?: string
    ) => {
      const centerLon = -animRef.current.rotLambda;
      const centerLat = -animRef.current.rotPhi;
      if (!isFrontVisible(lon, lat, centerLon, centerLat)) return;
      const pt = projection([lon, lat]);
      if (!pt) return;

      if (halo) {
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], radius + 3.2, 0, Math.PI * 2);
        ctx.fillStyle = halo;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(pt[0], pt[1], radius + 1, 0, Math.PI * 2);
      ctx.fillStyle = ringBg;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pt[0], pt[1], radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const strokeSegment = (
      fromLon: number,
      fromLat: number,
      toLon: number,
      toLat: number,
      color: string,
      width: number
    ) => {
      ctx.beginPath();
      pathGen({
        type: "LineString",
        coordinates: [
          [fromLon, fromLat],
          [toLon, toLat],
        ],
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    };

    let raf = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;

      const st = animRef.current;
      const { isDark: darkNow, landStyle: mode } = styleRef.current;
      const pal = darkNow ? PALETTE.dark : PALETTE.light;

      // ── 1. Advance camera & packet state ──
      let activeHopIndex = -1;
      let activeHopProgress = 0;
      let livePacketHead: { lon: number; lat: number } | null = null;
      let localPulse = 0;

      if (st.phase === "focusing" && st.route) {
        const p = Math.min(1, (now - st.focusStart) / st.focusDuration);
        const eased = easeInOutCubic(p);
        st.rotLambda = st.focusFromLambda + st.focusDeltaLambda * eased;
        st.rotPhi =
          st.focusFromPhi + (st.focusTargetPhi - st.focusFromPhi) * eased;

        if (p >= 1) {
          st.phase = "routing";
          st.routeStart = now;
          st.lastHopTick = 0;
          st.lastVisIdx = 0;
          setPhase("routing");
        }
      } else if (st.phase === "routing" && st.route) {
        const route = st.route;
        const rawP = Math.min(1, (now - st.routeStart) / st.routeDuration);

        if (route.isLocal) {
          const targetLam = -TORONTO.lon;
          const targetPhi = latitudeToRotPhi(TORONTO.lat);
          const follow = 1 - Math.exp(-dt * 0.015);
          st.rotLambda += shortestDegDelta(st.rotLambda, targetLam) * follow;
          st.rotPhi += (targetPhi - st.rotPhi) * follow;
          localPulse = Math.sin(rawP * Math.PI);
        } else {
          let idx = route.hops.length - 1;
          let hopP = 1;
          for (let i = 0; i < st.schedule.length; i++) {
            const slot = st.schedule[i]!;
            if (rawP <= slot.endNorm || i === st.schedule.length - 1) {
              idx = i;
              const span = Math.max(0.0001, slot.endNorm - slot.startNorm);
              hopP = Math.max(0, Math.min(1, (rawP - slot.startNorm) / span));
              break;
            }
          }

          if (idx > st.lastHopTick) {
            st.lastHopTick = idx;
            if (!route.hops[idx]?.from.waypoint) {
              playSyntheticTap(0.14);
            }
          }

          const curVisIdx = st.schedule[idx]?.visibleIdx ?? 0;
          if (curVisIdx !== st.lastVisIdx) {
            st.lastVisIdx = curVisIdx;
            setReachedVisibleIdx(curVisIdx);
          }

          activeHopIndex = idx;
          activeHopProgress = 1 - Math.pow(1 - hopP, 1.6);

          const curHop = route.hops[idx]!;
          const head = interpolateGeoPoint(
            curHop.from,
            curHop.to,
            activeHopProgress
          );
          livePacketHead = { lon: head.lon, lat: head.lat };

          const followRate = 1 - Math.exp(-dt * 0.012);
          st.rotLambda +=
            shortestDegDelta(st.rotLambda, -head.lon) * followRate;
          st.rotPhi += (latitudeToRotPhi(head.lat) - st.rotPhi) * followRate;
        }

        if (rawP >= 1) {
          st.phase = "landed";
          const finalVis = Math.max(0, route.visibleNodes.length - 1);
          st.lastVisIdx = finalVis;
          setReachedVisibleIdx(finalVis);
          setPhase("landed");
          playSilkyChime(0.38);
          haptic([20, 40, 30]);
        }
      } else if (st.phase === "landed") {
        const targetLam = -TORONTO.lon;
        const targetPhi = latitudeToRotPhi(TORONTO.lat);

        if (!st.dragging) {
          if (Math.abs(st.velocity) > 0.003) {
            st.rotLambda += st.velocity;
            st.velocity *= 0.92;
          } else if (!st.userSpunAfterLanding) {
            const remLam = shortestDegDelta(st.rotLambda, targetLam);
            const remPhi = targetPhi - st.rotPhi;
            if (Math.abs(remLam) > 0.08 || Math.abs(remPhi) > 0.08) {
              const settle = 1 - Math.exp(-dt * 0.015);
              st.rotLambda += remLam * settle;
              st.rotPhi += remPhi * settle;
            }
          }
        }
      } else {
        // Idle rotation
        if (!st.dragging) {
          if (Math.abs(st.velocity) > 0.003) {
            st.rotLambda += st.velocity;
            st.velocity *= 0.92;
          } else if (!reducedMotion) {
            st.rotLambda += dt * 0.01;
          }
          st.rotPhi +=
            (DEFAULT_ROT_PHI - st.rotPhi) * (1 - Math.exp(-dt * 0.008));
        }
      }

      projection.rotate([st.rotLambda, st.rotPhi, 0]);

      // ── 2. Render crisp 2D vector orthographic globe ──
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, STAGE_PX, STAGE_PX);

      // Sphere background disc + clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, GLOBE_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle =
        mode === "solid" ? pal.sphereFillSolid : pal.sphereFillOutline;
      ctx.fill();
      ctx.clip();

      // Continents: solid fill + soft coastline OR pure crisp coastline stroke only
      ctx.beginPath();
      pathGen(LAND_FEATURE);
      if (mode === "solid") {
        ctx.fillStyle = pal.landFill;
        ctx.fill();
        ctx.strokeStyle = pal.landStrokeSolid;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else {
        ctx.strokeStyle = pal.landStrokeOutline;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = "round";
        ctx.stroke();
      }

      // Subsea fiber cables & IXP hops
      if (st.route && !st.route.isLocal) {
        if (st.phase === "routing" && activeHopIndex >= 0) {
          for (let i = 0; i < activeHopIndex; i++) {
            const h = st.route.hops[i]!;
            strokeSegment(
              h.from.lon,
              h.from.lat,
              h.to.lon,
              h.to.lat,
              pal.cable,
              1.45
            );
          }

          const curHop = st.route.hops[activeHopIndex]!;
          const interp = geoInterpolate(
            [curHop.from.lon, curHop.from.lat],
            [curHop.to.lon, curHop.to.lat]
          );
          const tip = interp(activeHopProgress);
          strokeSegment(
            curHop.from.lon,
            curHop.from.lat,
            tip[0],
            tip[1],
            pal.packet,
            1.75
          );
        } else if (st.phase === "landed") {
          for (const h of st.route.hops) {
            strokeSegment(
              h.from.lon,
              h.from.lat,
              h.to.lon,
              h.to.lat,
              pal.cable,
              1.45
            );
          }
        }
      }

      // Markers: Origin, IXP relays, live packet head, and Toronto YYZ
      if (st.route && !st.route.isLocal && st.phase !== "idle") {
        const orig = st.route.nodes[0]!;
        drawDot(
          orig.lon,
          orig.lat,
          2.5,
          pal.packet,
          pal.nodeRingBg,
          st.phase === "focusing" ? pal.packetHalo : undefined
        );

        const maxRelay =
          st.phase === "landed"
            ? st.route.nodes.length - 1
            : Math.max(0, activeHopIndex + 1);
        for (let i = 1; i < maxRelay; i++) {
          const relay = st.route.nodes[i]!;
          if (relay.waypoint) continue;
          drawDot(relay.lon, relay.lat, 1.8, pal.cable, pal.nodeRingBg);
        }
      }

      if (livePacketHead) {
        drawDot(
          livePacketHead.lon,
          livePacketHead.lat,
          2.7,
          pal.packet,
          pal.nodeRingBg,
          pal.packetHalo
        );
      }

      // Toronto YYZ destination node
      if (st.phase === "landed") {
        drawDot(
          TORONTO.lon,
          TORONTO.lat,
          3.1,
          pal.landed,
          pal.nodeRingBg,
          pal.landedHalo
        );
      } else if (st.route?.isLocal && st.phase === "routing") {
        drawDot(
          TORONTO.lon,
          TORONTO.lat,
          2.6 + localPulse * 1.4,
          pal.packet,
          pal.nodeRingBg,
          pal.packetHalo
        );
      } else {
        drawDot(TORONTO.lon, TORONTO.lat, 2.3, pal.neutralPin, pal.nodeRingBg);
      }

      ctx.restore(); // end sphere clip

      // Crisp architectural 1px sphere rim
      ctx.beginPath();
      ctx.arc(cx, cy, GLOBE_RADIUS, 0, Math.PI * 2);
      ctx.strokeStyle = pal.sphereRim;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

      // Update Toronto HTML callout pin coordinate when landed
      if (st.phase === "landed") {
        const key = `${st.rotLambda.toFixed(2)}:${st.rotPhi.toFixed(2)}`;
        if (key !== st.lastProjectedKey) {
          st.lastProjectedKey = key;
          const visible = isFrontVisible(
            TORONTO.lon,
            TORONTO.lat,
            -st.rotLambda,
            -st.rotPhi
          );
          const pt = projection([TORONTO.lon, TORONTO.lat]);
          setPinPos({
            leftPct: pt ? (pt[0] / STAGE_PX) * 100 : 50,
            topPct: pt ? (pt[1] / STAGE_PX) * 100 : 36,
            visible: visible && Boolean(pt),
          });
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const resolveActiveOrigin = useCallback((): GeoPoint => {
    const trimmedFrom = from.trim();
    if (
      detectedPoint &&
      (!trimmedFrom ||
        trimmedFrom.toLowerCase() === detectedPoint.label.toLowerCase())
    ) {
      return detectedPoint;
    }
    if (!trimmedFrom) {
      return { label: "Lisbon", code: "LIS", lat: 38.72, lon: -9.14 };
    }
    return resolveOrigin(trimmedFrom);
  }, [detectedPoint, from]);

  const handleSend = useCallback(() => {
    const trimmed = message.trim();
    const sentStrokes = strokes;
    if ((!trimmed && sentStrokes.length === 0) || phase === "focusing" || phase === "routing") {
      return;
    }

    const trimmedReply = replyTo.trim();

    if (wantReply && !trimmedReply) {
      setSendError(
        "Add your email or social handle so I can reach back, or switch to note only."
      );
      replyInputRef.current?.focus();
      return;
    }

    void playClickSound({ volume: 0.55 });
    haptic(35);

    const origin = resolveActiveOrigin();
    const route = findSubseaRoute(origin);
    const { durationMs, schedule } = buildHopSchedule(route);
    const fromLabel = from.trim() || origin.label || "anywhere";
    const hopChain = route.isLocal
      ? "LOC → YYZ"
      : route.visibleNodes.map((n) => n.code).join(" → ");

    setSendError(null);
    setActiveRoute(route);
    setReachedVisibleIdx(0);
    setMessage("");
    setStrokes([]);
    setShowSketch(false);

    void fetch("/api/postcard", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Postcard-Request": "1",
      },
      body: JSON.stringify({
        message: trimmed,
        from: fromLabel,
        replyTo: wantReply ? trimmedReply : "",
        route: hopChain,
        distanceKm: route.totalKm,
        estimatedMs: route.estimatedMs,
        ...(sentStrokes.length > 0
          ? {
              sketch: {
                w: SKETCH_WIDTH,
                h: SKETCH_HEIGHT,
                strokes: sentStrokes,
              },
            }
          : {}),
        website: honeypot,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            data?.error || "Could not send postcard. Use the email below."
          );
        }
      })
      .catch((err: unknown) => {
        animRef.current.phase = "idle";
        animRef.current.route = null;
        setActiveRoute(null);
        setPhase("idle");
        setMessage((curr) => curr || trimmed);
        if (sentStrokes.length > 0) {
          setStrokes((curr) => (curr.length > 0 ? curr : sentStrokes));
          setShowSketch(true);
        }
        setSendError(
          err instanceof Error
            ? err.message
            : "Could not send postcard. Use the email below."
        );
      });

    const st = animRef.current;
    st.route = route;
    st.schedule = schedule;
    st.routeDuration = durationMs;
    st.lastProjectedKey = "";
    st.userSpunAfterLanding = false;
    st.velocity = 0;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      st.rotLambda = -TORONTO.lon;
      st.rotPhi = latitudeToRotPhi(TORONTO.lat);
      st.phase = "landed";
      setReachedVisibleIdx(Math.max(0, route.visibleNodes.length - 1));
      setPhase("landed");
      playSilkyChime(0.35);
      return;
    }

    const startNode = route.nodes[0]!;
    const targetLam = -startNode.lon;
    const targetPhi = latitudeToRotPhi(startNode.lat);
    const deltaLam = shortestDegDelta(st.rotLambda, targetLam);

    st.focusFromLambda = st.rotLambda;
    st.focusDeltaLambda = deltaLam;
    st.focusFromPhi = st.rotPhi;
    st.focusTargetPhi = targetPhi;
    st.focusDuration = Math.max(
      340,
      Math.min(600, 300 + (Math.abs(deltaLam) / 180) * 280)
    );
    st.focusStart = performance.now();
    st.phase = "focusing";
    setPhase("focusing");
  }, [
    from,
    honeypot,
    message,
    phase,
    replyTo,
    resolveActiveOrigin,
    strokes,
    wantReply,
  ]);

  const handleWriteAnother = () => {
    void playClickSound({ volume: 0.4 });
    animRef.current.phase = "idle";
    animRef.current.route = null;
    setActiveRoute(null);
    setSendError(null);
    setPhase("idle");
    inputRef.current?.focus();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase === "focusing" || phase === "routing") return;
    animRef.current.dragging = true;
    animRef.current.velocity = 0;
    animRef.current.userSpunAfterLanding = true;
    animRef.current.lastX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!animRef.current.dragging) return;
    const dx = e.clientX - animRef.current.lastX;
    animRef.current.lastX = e.clientX;
    const step = dx * 0.55;
    animRef.current.rotLambda += step;
    animRef.current.velocity = step * 0.5;
  };

  const onPointerUp = () => {
    animRef.current.dragging = false;
  };

  const hasDraft = message.trim().length > 0;
  const hasSketch = strokes.length > 0;
  const hasContent = hasDraft || hasSketch;
  const isBusy = phase === "focusing" || phase === "routing";
  const canSend = hasContent && !isBusy;
  const showRouteRing = Boolean(activeRoute && (isBusy || phase === "landed"));
  const attachedSvgPath = useMemo(
    () =>
      strokes.length > 0
        ? sketchToSvgPath({ w: SKETCH_WIDTH, h: SKETCH_HEIGHT, strokes })
        : "",
    [strokes]
  );

  return (
    <div className="mx-auto w-full max-w-[32rem]">
      {/* Vector Orthographic Globe + Concentric Curved Hop Ring */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ width: STAGE_PX, height: STAGE_PX }}
        className={cn(
          "relative mx-auto select-none",
          !isBusy ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        )}
        title="Drag to spin"
      >
        <canvas
          ref={canvasRef}
          style={{ width: STAGE_PX, height: STAGE_PX }}
          aria-label="Interactive subsea fiber routing globe"
        />

        {/* Curved hop-by-hop routing ring hugging the exact outer circle of the globe */}
        <svg
          viewBox={`0 0 ${STAGE_PX} ${STAGE_PX}`}
          aria-hidden={!showRouteRing}
          className={cn(
            "pointer-events-none absolute inset-0 size-full overflow-visible transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.2,0,0,1)]",
            showRouteRing ? "scale-100 opacity-100" : "scale-[0.97] opacity-0"
          )}
        >
          <defs>
            <path id={arcPathId} d={ROUTE_ARC_D} fill="none" />
          </defs>

          {activeRoute ? (
            <text
              style={{
                fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
              }}
              className="text-[10.5px] tracking-[0.03em]"
            >
              <textPath
                href={`#${arcPathId}`}
                startOffset="50%"
                textAnchor="middle"
              >
                {activeRoute.isLocal ? (
                  <>
                    <tspan className="fill-foreground/80">LOC</tspan>
                    <tspan className="fill-muted-foreground/60">
                      {"\u2009→\u2009"}
                    </tspan>
                    <tspan className="fill-foreground font-semibold">YYZ</tspan>
                  </>
                ) : (
                  activeRoute.visibleNodes.map((node, idx) => {
                    const isDone =
                      phase === "landed" || idx < reachedVisibleIdx;
                    const isCurrent = isBusy && idx === reachedVisibleIdx;
                    const isLast =
                      idx === activeRoute.visibleNodes.length - 1;

                    return (
                      <tspan key={`${node.id}-${idx}`}>
                        <tspan
                          className={cn(
                            "transition-colors duration-150",
                            (isLast && phase === "landed") || isCurrent
                              ? "fill-foreground font-semibold"
                              : isDone
                                ? "fill-foreground/80"
                                : "fill-muted-foreground/35"
                          )}
                        >
                          {node.code}
                        </tspan>
                        {!isLast && (
                          <tspan
                            className={cn(
                              isDone
                                ? "fill-muted-foreground/65"
                                : "fill-muted-foreground/25"
                            )}
                          >
                            {"\u2009→\u2009"}
                          </tspan>
                        )}
                      </tspan>
                    );
                  })
                )}
              </textPath>
            </text>
          ) : null}
        </svg>

        {/* Compact Landed badge on YYZ */}
        <div
          aria-hidden={!(phase === "landed" && pinPos.visible)}
          style={{
            left: `${pinPos.leftPct}%`,
            top: `${pinPos.topPct}%`,
          }}
          className={cn(
            "pointer-events-none absolute -translate-x-1/2 -translate-y-full pb-1.5 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
            phase === "landed" && pinPos.visible
              ? "scale-100 opacity-100"
              : "translate-y-[-85%] scale-95 opacity-0"
          )}
        >
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-1.5 rounded-sm bg-background/95 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground shadow-xs ring-1 ring-foreground/12 dark:ring-white/15">
              <Image
                src="/img/portrait.jpg"
                alt=""
                width={14}
                height={14}
                className="size-3.5 rounded-xs object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
              />
              <span>Toronto</span>
            </div>
            <span className="h-2.5 w-px bg-foreground/75" />
          </div>
        </div>
      </div>

      {/* Concentric Mira Input Card (note-only single row by default; optional draw pad & reply strip unfold inside) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (phase === "landed" && !hasContent) handleWriteAnother();
          else handleSend();
        }}
        className="relative z-10 -mt-9 overflow-hidden rounded-lg bg-card shadow-xs ring-1 ring-foreground/10 dark:ring-white/12"
      >
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="pointer-events-none absolute size-0 opacity-0"
        />

        <div className="flex items-center gap-1.5 p-2 pl-3.5">
          <input
            ref={inputRef}
            type="text"
            maxLength={140}
            value={message}
            onFocus={() => {
              if (phase === "landed") {
                animRef.current.phase = "idle";
                setPhase("idle");
              }
            }}
            onChange={(e) => {
              setMessage(e.target.value);
              if (sendError) setSendError(null);
              if (phase === "landed") {
                animRef.current.phase = "idle";
                setPhase("idle");
              }
            }}
            placeholder={
              showSketch
                ? "Add a note (optional)..."
                : "Don't hesitate to say hi..."
            }
            aria-label="Say hi"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
          />

          <button
            type="button"
            aria-expanded={showSketch}
            aria-controls={sketchDrawerId}
            disabled={isBusy}
            onClick={() => {
              void playClickSound({ volume: 0.35 });
              if (phase === "landed") {
                animRef.current.phase = "idle";
                setPhase("idle");
              }
              setShowSketch((prev) => !prev);
            }}
            title={showSketch ? "Hide drawing canvas" : "Draw a handwritten card or doodle"}
            aria-label={showSketch ? "Hide drawing canvas" : "Draw a handwritten card or doodle"}
            className={cn(
              "relative inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-40",
              showSketch
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            )}
          >
            <PencilLine className="size-4" strokeWidth={1.75} />
            {hasSketch && !showSketch ? (
              <span
                aria-hidden
                className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-foreground"
              />
            ) : null}
          </button>

          <button
            type="submit"
            disabled={isBusy || (phase === "idle" && !canSend)}
            className={cn(
              "relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3.5 text-xs font-medium after:absolute after:-inset-y-1.5 after:inset-x-0",
              "transition-[transform,background-color,color,opacity] duration-150 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.96]",
              "disabled:pointer-events-none disabled:opacity-35",
              phase === "landed" && !hasContent
                ? "border border-border bg-secondary text-foreground"
                : "bg-foreground text-background hover:opacity-90"
            )}
          >
            <span>
              {isBusy
                ? "Routing"
                : phase === "landed" && !hasContent
                  ? "Sent"
                  : "Send"}
            </span>

            <span className="relative inline-flex size-3 items-center justify-center">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className={cn(
                  "absolute size-3 transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                  phase === "idle" || (phase === "landed" && hasContent)
                    ? "scale-100 opacity-100 blur-0"
                    : "scale-25 opacity-0 blur-[4px]"
                )}
              >
                <path d="M14 2 7.5 8.5" />
                <path d="m14 2-4.2 12-2.3-5.5L2 6.2 14 2Z" />
              </svg>

              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden
                className={cn(
                  "absolute size-3 animate-spin transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                  isBusy
                    ? "scale-100 opacity-100 blur-0"
                    : "scale-25 opacity-0 blur-[4px]"
                )}
              >
                <path d="M8 2.2a5.8 5.8 0 1 1-4.1 1.7" />
              </svg>

              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className={cn(
                  "absolute size-3 transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                  phase === "landed" && !hasContent
                    ? "scale-100 opacity-100 blur-0"
                    : "scale-25 opacity-0 blur-[4px]"
                )}
              >
                <circle cx="8" cy="8" r="5.8" />
                <path d="m5.6 8.1 1.6 1.6 3.3-3.4" />
              </svg>
            </span>
          </button>
        </div>

        {/* Attached Card Preview Strip (visible when a drawing is attached and the canvas is folded) */}
        {!showSketch && hasSketch ? (
          <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-3.5 py-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                void playClickSound({ volume: 0.35 });
                setShowSketch(true);
              }}
              className="group flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
              title="Click to edit attached card"
            >
              <span className="flex h-7 w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-sm bg-background ring-1 ring-border transition-colors group-hover:ring-foreground/30">
                <svg
                  viewBox={`0 0 ${SKETCH_WIDTH} ${SKETCH_HEIGHT}`}
                  className="size-full text-foreground"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d={attachedSvgPath}
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="truncate text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                Card attached · <span className="underline decoration-dotted underline-offset-3">edit</span>
              </span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                void playClickSound({ volume: 0.3 });
                setStrokes([]);
              }}
              aria-label="Detach drawing"
              title="Remove attached card"
              className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {/* Optional Handwritten / Doodle Canvas Strip */}
        <div
          id={sketchDrawerId}
          inert={!showSketch ? true : undefined}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-220 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
            showSketch ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <SketchPad
              strokes={strokes}
              onChange={(next) => {
                setStrokes(next);
                if (sendError) setSendError(null);
                if (phase === "landed") {
                  animRef.current.phase = "idle";
                  setPhase("idle");
                }
              }}
              onAttachDone={() => setShowSketch(false)}
              disabled={isBusy}
            />
          </div>
        </div>

        {/* Optional Single-Line Reply Field */}
        <div
          id={replyDrawerId}
          inert={!wantReply ? true : undefined}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
            wantReply ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="border-t border-border/60 bg-background/40">
              <input
                ref={replyInputRef}
                type="text"
                maxLength={96}
                autoComplete="email"
                disabled={isBusy}
                value={replyTo}
                onChange={(e) => {
                  setReplyTo(e.target.value);
                  if (sendError) setSendError(null);
                }}
                placeholder="Your email or @handle..."
                aria-label="Your email or social handle for reply"
                className="w-full bg-transparent px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/55 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Quiet Origin & Reply Toggle */}
      <div className="mt-2 flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1">
          <span>From</span>
          {editingFrom ? (
            <input
              type="text"
              value={from}
              maxLength={22}
              autoFocus
              onBlur={() => setEditingFrom(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  setEditingFrom(false);
                }
              }}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="city"
              className="w-24 border-b border-border bg-transparent text-[11px] text-foreground focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingFrom(true)}
              disabled={isBusy}
              className="relative cursor-pointer truncate text-foreground/80 underline decoration-dotted decoration-border underline-offset-3 after:absolute after:-inset-y-2 after:inset-x-0 hover:text-foreground disabled:pointer-events-none"
              title="Click to change origin city"
            >
              {from.trim() || "anywhere"}
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {phase === "focusing" ? (
            <span className="font-mono text-foreground tabular-nums">
              locating…
            </span>
          ) : phase === "routing" ? (
            <span className="font-mono text-foreground tabular-nums">
              routing…
            </span>
          ) : phase === "landed" && activeRoute && !hasContent ? (
            <span className="font-mono text-foreground tabular-nums">
              <code>~{activeRoute.estimatedMs} ms</code>
            </span>
          ) : (
            <>
              {hasDraft ? (
                <span className="font-mono text-[10.5px] text-muted-foreground/75 tabular-nums">
                  {message.length}/140
                </span>
              ) : null}
              <button
                type="button"
                aria-expanded={wantReply}
                aria-controls={replyDrawerId}
                disabled={isBusy}
                onClick={() => {
                  void playClickSound({ volume: 0.35 });
                  setSendError(null);
                  setWantReply((prev) => {
                    const next = !prev;
                    if (next) {
                      window.setTimeout(() => {
                        if (!message.trim() && !hasSketch) inputRef.current?.focus();
                        else replyInputRef.current?.focus();
                      }, 40);
                    }
                    return next;
                  });
                }}
                className="relative cursor-pointer text-foreground/80 underline decoration-dotted decoration-border underline-offset-3 after:absolute after:-inset-y-2 after:inset-x-0 hover:text-foreground disabled:pointer-events-none"
              >
                {wantReply ? "note only" : "want a reply?"}
              </button>
            </>
          )}
        </div>
      </div>

      {sendError ? (
        <p
          role="status"
          className="mt-1 px-1 font-mono text-[10.5px] text-muted-foreground"
        >
          {sendError}
        </p>
      ) : null}
    </div>
  );
}
