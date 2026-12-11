import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { loadRoadmaps } from "@/lib/roadmap/github";
import type { RoadmapItem, RoadmapStatus } from "@/lib/roadmap/schema";
import {
  buildPhaseMap,
  countSkills,
  deriveEffectiveStatus,
  findMilestone,
} from "@/lib/roadmap/tree";

export const runtime = "nodejs";

type CardTheme = "light" | "dark";

interface ThemePalette {
  bg: string;
  cardBg: string;
  itemBg: string;
  footerBg: string;
  border: string;
  line: string;
  gridLine: string;
  fg: string;
  muted: string;
  accent: string;
  accentBg: string;
  accentBorder: string;
  trackBg: string;
  status: Record<
    RoadmapStatus,
    { label: string; color: string; bg: string; border: string; dot: string }
  >;
}

const PALETTES: Record<CardTheme, ThemePalette> = {
  light: {
    bg: "#f8f8f6",
    cardBg: "#efefec",
    itemBg: "#f8f8f6",
    footerBg: "#efefec",
    border: "#e2e2de",
    line: "#e2e2de",
    gridLine: "rgba(24, 24, 27, 0.03)",
    fg: "#18181b",
    muted: "#52525b",
    accent: "#0a71b1",
    accentBg: "rgba(10, 113, 177, 0.09)",
    accentBorder: "rgba(10, 113, 177, 0.3)",
    trackBg: "#e2e2de",
    status: {
      completed: {
        label: "Done",
        color: "#048233",
        bg: "rgba(4, 130, 51, 0.12)",
        border: "rgba(4, 130, 51, 0.35)",
        dot: "#048233",
      },
      "in-progress": {
        label: "In progress",
        color: "#db8f03",
        bg: "rgba(219, 143, 3, 0.14)",
        border: "rgba(219, 143, 3, 0.42)",
        dot: "#db8f03",
      },
      queued: {
        label: "Not started",
        color: "#71717a",
        bg: "rgba(113, 113, 122, 0.1)",
        border: "#d4d4d8",
        dot: "#a1a1aa",
      },
    },
  },
  dark: {
    bg: "#09090b",
    cardBg: "#18181b",
    itemBg: "#09090b",
    footerBg: "#18181b",
    border: "#27272a",
    line: "#27272a",
    gridLine: "rgba(255, 255, 255, 0.03)",
    fg: "#fafafa",
    muted: "#a1a1aa",
    accent: "#58a9e9",
    accentBg: "rgba(88, 169, 233, 0.14)",
    accentBorder: "rgba(88, 169, 233, 0.4)",
    trackBg: "#27272a",
    status: {
      completed: {
        label: "Done",
        color: "#4cbc64",
        bg: "rgba(76, 188, 100, 0.15)",
        border: "rgba(76, 188, 100, 0.4)",
        dot: "#4cbc64",
      },
      "in-progress": {
        label: "In progress",
        color: "#f2af54",
        bg: "rgba(242, 175, 84, 0.15)",
        border: "rgba(242, 175, 84, 0.45)",
        dot: "#f2af54",
      },
      queued: {
        label: "Not started",
        color: "#a1a1aa",
        bg: "rgba(161, 161, 170, 0.12)",
        border: "#3f3f46",
        dot: "#71717a",
      },
    },
  },
};

function collectAllLeafSkills(
  items?: RoadmapItem[],
): { title: string; status: RoadmapStatus }[] {
  if (!items?.length) return [];
  const out: { title: string; status: RoadmapStatus }[] = [];
  for (const item of items) {
    if (
      (item.kind === "group" || item.kind === "stack") &&
      item.children?.length
    ) {
      out.push(...collectAllLeafSkills(item.children));
    } else {
      out.push({ title: item.title, status: deriveEffectiveStatus(item) });
      if (item.children?.length) {
        out.push(...collectAllLeafSkills(item.children));
      }
    }
  }
  return out;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const trackId = searchParams.get("track") ?? "network-engineer";
  const itemId = searchParams.get("id");
  const themeParam = searchParams.get("theme");
  const theme: CardTheme = themeParam === "dark" ? "dark" : "light";
  const p = PALETTES[theme];

  const { data } = await loadRoadmaps();
  const doc =
    data.roadmaps.find((r) => r.id === trackId) ?? data.roadmaps[0];

  if (!doc) {
    return new Response("Roadmap not found", { status: 404 });
  }

  const found = itemId ? findMilestone(doc.items, itemId) : null;
  const target = found?.item ?? doc.items[0];
  const phase = found?.phase ?? target?.phase ?? "Roadmap";
  const effectiveStatus = deriveEffectiveStatus(target);
  const statusMeta = p.status[effectiveStatus];

  const phaseMap = buildPhaseMap(doc.items);
  const phaseItems = doc.items.filter((item) => phaseMap[item.id] === phase);
  const scope = countSkills(phaseItems.length > 0 ? phaseItems : doc.items);
  const scopeDonePct =
    scope.total > 0 ? Math.round((scope.done / scope.total) * 100) : 0;
  const scopeActivePct =
    scope.total > 0 ? Math.round((scope.inProgress / scope.total) * 100) : 0;

  const subCounts = countSkills(target.children);
  const hasSubSkills = subCounts.total > 0;
  const milestonePct = hasSubSkills
    ? Math.round((subCounts.done / subCounts.total) * 100)
    : effectiveStatus === "completed"
      ? 100
      : effectiveStatus === "in-progress"
        ? 50
        : 0;
  const remaining = Math.max(0, subCounts.total - subCounts.done);
  void remaining;

  const allLeaves = collectAllLeafSkills(target.children);
  const visibleChecklist = allLeaves.slice(0, 6);
  const extraLeaves = allLeaves.slice(6);
  const extraDone = extraLeaves.filter((s) => s.status === "completed").length;
  const extraInProgress = extraLeaves.filter(
    (s) => s.status === "in-progress",
  ).length;
  const extraQueued = extraLeaves.length - extraDone - extraInProgress;

  // Radial dot-matrix dial geometry (bigger when standalone without a right checklist)
  const dialSize = hasSubSkills ? 268 : 316;
  const cx = dialSize / 2;
  const cy = dialSize / 2;
  const innerCircleR = hasSubSkills ? 58 : 68;
  const dotStep = hasSubSkills ? 6.8 : 8.0;
  const spokeCount = 48;
  const dotSource =
    allLeaves.length > 0
      ? allLeaves
      : [{ id: target.id, title: target.title, status: effectiveStatus }];

  const radialTicks = Array.from({ length: 24 }, (_, idx) => {
    const angle = (idx / 24) * Math.PI * 2 - Math.PI / 2;
    const isMajor = idx % 6 === 0;
    const r1 = innerCircleR + 3;
    const r2 = innerCircleR + (isMajor ? 9 : 6);
    return {
      key: `tick-${idx}`,
      x1: +(cx + Math.cos(angle) * r1).toFixed(2),
      y1: +(cy + Math.sin(angle) * r1).toFixed(2),
      x2: +(cx + Math.cos(angle) * r2).toFixed(2),
      y2: +(cy + Math.sin(angle) * r2).toFixed(2),
      isMajor,
    };
  });

  const radialDots: Array<{
    key: string;
    x: number;
    y: number;
    r: number;
    fill: string;
    opacity: number;
  }> = [];

  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2 - Math.PI / 2;
    const skillIdx = Math.floor((i / spokeCount) * dotSource.length);
    const skill = dotSource[skillIdx];
    const localPhase = ((i / spokeCount) * dotSource.length) % 1;
    // Gentle spiral + harmonic modulation for the kinetic dot-field silhouette
    const spiral = 0.8 + 0.2 * (i / spokeCount);
    const wave = 0.65 + 0.35 * Math.sin(localPhase * Math.PI);
    const maxDots =
      skill.status === "completed"
        ? Math.max(5, Math.round(9 * wave * spiral))
        : skill.status === "in-progress"
          ? Math.max(4, Math.round(7 * wave * spiral))
          : Math.max(2, Math.round(4 * wave));

    const baseFill =
      skill.status === "completed"
        ? p.status.completed.dot
        : skill.status === "in-progress"
          ? p.status["in-progress"].dot
          : p.border;

    for (let d = 0; d < maxDots; d++) {
      const dist = innerCircleR + 16 + d * dotStep;
      const isTip = d === maxDots - 1 && skill.status !== "queued";
      radialDots.push({
        key: `dot-${i}-${d}`,
        x: +(cx + Math.cos(angle) * dist).toFixed(2),
        y: +(cy + Math.sin(angle) * dist).toFixed(2),
        r: isTip ? (hasSubSkills ? 2.7 : 3.2) : hasSubSkills ? 2.3 : 2.7,
        fill:
          isTip && skill.status === "completed"
            ? p.accent
            : baseFill,
        opacity:
          skill.status === "queued"
            ? 0.55
            : 0.45 + 0.55 * ((d + 1) / maxDots),
      });
    }
  }

  const host = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "rajkumarneupane.com"
  ).replace(/^https?:\/\//, "");

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: p.bg,
          color: p.fg,
          fontFamily: "sans-serif",
          backgroundImage: `linear-gradient(to right, ${p.gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${p.gridLine} 1px, transparent 1px)`,
          backgroundSize: "32px 32px",
        }}
      >
        {/* Main Two-Column Content */}
        <div
          style={{
            display: "flex",
            flex: 1,
            padding: "40px 48px 28px",
            gap: "40px",
            alignItems: "stretch",
          }}
        >
          {/* Left Column: Header + Ring Gauge */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: hasSubSkills ? "48%" : "100%",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* Track + Phase Row */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "9px",
                    height: "9px",
                    borderRadius: "999px",
                    backgroundColor: p.accent,
                  }}
                />
                <span style={{ fontSize: "17px", color: p.muted, fontWeight: 500 }}>
                  {doc.title}
                </span>
                <div
                  style={{
                    display: "flex",
                    padding: "4px 14px",
                    borderRadius: "999px",
                    border: `1px solid ${p.accentBorder}`,
                    backgroundColor: p.accentBg,
                    color: p.accent,
                    fontSize: "15px",
                    fontWeight: 600,
                  }}
                >
                  {phase}
                </div>
              </div>

              {/* Milestone Title */}
              <div
                style={{
                  display: "flex",
                  fontSize: "44px",
                  fontWeight: 700,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.12,
                  color: p.fg,
                }}
              >
                {target.title}
              </div>

              {/* Status pill + sub-count */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "5px 14px",
                    borderRadius: "999px",
                    border: `1px solid ${statusMeta.border}`,
                    backgroundColor: statusMeta.bg,
                    color: statusMeta.color,
                    fontSize: "16px",
                    fontWeight: 600,
                  }}
                >
                  <div
                    style={{
                      width: "7px",
                      height: "7px",
                      borderRadius: "999px",
                      backgroundColor: statusMeta.dot,
                    }}
                  />
                  <span>{statusMeta.label}</span>
                </div>
                {hasSubSkills ? (
                  <span style={{ fontSize: "17px", color: p.muted }}>
                    {`${subCounts.done} / ${subCounts.total} skills`}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Center Radial Dot-Matrix Dial */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                flex: 1,
                marginTop: hasSubSkills ? "-4px" : "-24px",
                marginBottom: hasSubSkills ? "4px" : "18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  width: `${dialSize}px`,
                  height: `${dialSize}px`,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width={dialSize}
                  height={dialSize}
                  viewBox={`0 0 ${dialSize} ${dialSize}`}
                  style={{ position: "absolute", top: 0, left: 0 }}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={innerCircleR}
                    fill={p.cardBg}
                    stroke={p.border}
                    strokeWidth="1.25"
                  />
                  {radialTicks.map((t) => (
                    <line
                      key={t.key}
                      x1={t.x1}
                      y1={t.y1}
                      x2={t.x2}
                      y2={t.y2}
                      stroke={p.muted}
                      strokeWidth={t.isMajor ? "1.4" : "1"}
                      strokeOpacity={t.isMajor ? "0.65" : "0.35"}
                    />
                  ))}
                  {radialDots.map((dot) => (
                    <circle
                      key={dot.key}
                      cx={dot.x}
                      cy={dot.y}
                      r={dot.r}
                      fill={dot.fill}
                      fillOpacity={dot.opacity}
                    />
                  ))}
                </svg>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: hasSubSkills ? "36px" : "42px",
                      fontWeight: 700,
                      letterSpacing: "-0.03em",
                      color: p.fg,
                      lineHeight: 1,
                    }}
                  >
                    {`${milestonePct}%`}
                  </span>
                  <span
                    style={{
                      fontSize: "13px",
                      color: p.muted,
                      marginTop: "5px",
                    }}
                  >
                    {hasSubSkills
                      ? `${subCounts.done} / ${subCounts.total}`
                      : statusMeta.label}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Skills Inside This Build */}
          {hasSubSkills ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                borderRadius: "20px",
                border: `1.5px solid ${p.border}`,
                backgroundColor: p.cardBg,
                padding: "24px 26px",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                {/* Header */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: "14px",
                    borderBottom: `1px solid ${p.line}`,
                  }}
                >
                  <span
                    style={{
                      fontSize: "19px",
                      fontWeight: 600,
                      color: p.fg,
                    }}
                  >
                    Inside this milestone
                  </span>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: 600,
                      color: p.status.completed.color,
                    }}
                  >
                    {`${subCounts.done} / ${subCounts.total}`}
                  </span>
                </div>

                {/* 2-Column Checklist Grid */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  {visibleChecklist.map((skill) => {
                    const sMeta = p.status[skill.status];
                    return (
                      <div
                        key={skill.title}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          width: "48%",
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: `1px solid ${p.border}`,
                          backgroundColor: p.itemBg,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "22px",
                            height: "22px",
                            borderRadius: "999px",
                            backgroundColor: sMeta.bg,
                            flexShrink: 0,
                          }}
                        >
                          {skill.status === "completed" ? (
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke={sMeta.color}
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M20 6L9 17l-5-5" />
                            </svg>
                          ) : skill.status === "in-progress" ? (
                            <div
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "999px",
                                backgroundColor: sMeta.dot,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "999px",
                                border: `1.5px solid ${sMeta.dot}`,
                              }}
                            />
                          )}
                        </div>
                        <span
                          style={{
                            fontSize: "16px",
                            fontWeight: 500,
                            color:
                              skill.status === "queued" ? p.muted : p.fg,
                            overflow: "hidden",
                          }}
                        >
                          {skill.title.length > 18
                            ? `${skill.title.slice(0, 16)}…`
                            : skill.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Overflow Summary Footer */}
              {extraLeaves.length > 0 ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 16px",
                    borderRadius: "12px",
                    border: `1px solid ${p.line}`,
                    backgroundColor: p.bg,
                    fontSize: "15px",
                    color: p.muted,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "999px",
                        backgroundColor: p.status.completed.dot,
                      }}
                    />
                    <span style={{ color: p.fg, fontWeight: 500 }}>
                      {`+${extraDone} more completed`}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    {extraInProgress > 0 ? (
                      <span style={{ color: p.status["in-progress"].color }}>
                        {`${extraInProgress} in progress`}
                      </span>
                    ) : null}
                    {extraQueued > 0 ? (
                      <span>{`${extraQueued} remaining`}</span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Bottom Phase-Scoped Footer */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            padding: "18px 48px 24px",
            borderTop: `1px solid ${p.line}`,
            backgroundColor: p.footerBg,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "17px",
              color: p.muted,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <span style={{ color: p.fg, fontWeight: 600 }}>
                {`${phase} · ${scope.done} of ${scope.total} skills done (${scopeDonePct}%)`}
              </span>
              {scope.inProgress > 0 ? (
                <span style={{ color: p.status["in-progress"].color }}>
                  {`· ${scope.inProgress} in progress`}
                </span>
              ) : null}
            </div>
            <span style={{ fontWeight: 500 }}>{host}</span>
          </div>

          <div
            style={{
              display: "flex",
              width: "100%",
              height: "9px",
              borderRadius: "999px",
              backgroundColor: p.trackBg,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${scopeDonePct}%`,
                height: "100%",
                backgroundColor: p.status.completed.dot,
              }}
            />
            <div
              style={{
                width: `${scopeActivePct}%`,
                height: "100%",
                backgroundColor: p.status["in-progress"].dot,
              }}
            />
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
