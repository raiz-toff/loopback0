"use client";

// Adapted from chanhdai.com's WorkExperience block (MIT, © Chánh Đại):
// company → positions grouping, a timeline rail, collapsible position details,
// and skill chips — rebuilt on this site's tokens with a CSS-only collapse
// (no date-fns / react-markdown / radix deps).

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

import type { ExperienceCompany, ExperiencePosition } from "@/data/profile";
import { cn } from "@/lib/cn";
import { useClickSound } from "@/hooks/use-click-sound";
import { haptic } from "@/lib/haptic";
import {
  BriefcaseIcon,
  ChevronDownIcon,
  GraduationCapIcon,
  HandshakeIcon,
  ChipIcon,
  ClipboardListIcon,
  ProductTesterIcon,
  ScooterIcon,
  ServerIcon,
  WrenchIcon,
} from "./icons";

const KIND_ICON = {
  server: ServerIcon,
  grad: GraduationCapIcon,
  briefcase: BriefcaseIcon,
  wrench: WrenchIcon,
  tester: ProductTesterIcon,
  scooter: ScooterIcon,
  handshake: HandshakeIcon,
  clipboard: ClipboardListIcon,
  chip: ChipIcon,
} as const;

export function WorkExperience({
  companies,
  initialVisible = 2,
}: {
  companies: ExperienceCompany[];
  initialVisible?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [playClick] = useClickSound();

  const visibleCompanies = companies.slice(0, initialVisible);
  const hiddenCompanies = companies.slice(initialVisible);
  const hasMore = hiddenCompanies.length > 0;

  const handleToggle = () => {
    playClick();
    haptic();
    setExpanded((prev) => !prev);
  };

  return (
    <div className="relative text-foreground">
      {/* Primary visible experiences (top 2) */}
      {visibleCompanies.map((company) => (
        <CompanyItem key={company.id} company={company} />
      ))}

      {/* Collapsible remaining experiences */}
      {hasMore && (
        <>
          <div
            // Collapsed: `inert` keeps keyboard focus and screen readers out of the hidden roles.
            inert={!expanded}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
              expanded
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="min-h-0 overflow-hidden">
              {hiddenCompanies.map((company) => (
                <CompanyItem key={company.id} company={company} />
              ))}
            </div>
          </div>

          {/* Smooth gradient fade up over bottom of visible items when collapsed */}
          {!expanded && (
            <div
              aria-hidden="true"
              className="pointer-events-none -mt-20 h-20 w-full bg-gradient-to-t from-background via-background/80 to-transparent relative z-10"
            />
          )}

          {/* Expand / Collapse toggle button */}
          <div className="relative z-20 flex items-center justify-center py-4">
            <button
              type="button"
              onClick={handleToggle}
              aria-expanded={expanded}
              className="group inline-flex items-center gap-2 rounded-lg border border-line bg-muted/40 px-3.5 py-1.5 font-mono text-xs font-medium text-muted-foreground shadow-xs transition-all hover:border-border hover:bg-muted hover:text-foreground active:scale-95 cursor-pointer select-none"
            >
              <span>
                {expanded ? "Show less" : `Show more (${hiddenCompanies.length})`}
              </span>
              <ChevronDownIcon
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-300 group-hover:text-foreground",
                  expanded && "rotate-180"
                )}
              />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function CompanyItem({ company }: { company: ExperienceCompany }) {
  return (
    <div className="screen-line-bottom space-y-4 px-4 py-5">
      <div className="group flex items-center gap-3">
        <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full">
          {company.logo ? (
            <Image
              src={company.logo}
              alt={company.org}
              width={24}
              height={24}
              className={
                // Full-bleed logos: Best Buy's yellow tag, and the RN tile on the home lab.
                company.id === "best-buy" || company.id === "home-lab"
                  ? "size-6 object-cover rounded-full shadow-2xs"
                  : "size-6 p-0.5 rounded-full bg-white object-contain shadow-2xs"
              }
              aria-hidden
            />
          ) : (
            <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          )}
        </span>

        <h3 className="text-base leading-snug font-semibold">
          {company.website ? (
            <a
              className="link"
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              {company.org}
            </a>
          ) : (
            company.org
          )}
        </h3>

        {company.current && (
          <span
            className="flex size-2 items-center justify-center"
            aria-label="Current"
          >
            <span className="size-2 rounded-full bg-led-green" />
          </span>
        )}

        <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground/70">
          {company.where}
        </span>
      </div>

      {/* timeline rail runs through the position icons */}
      <div className="relative space-y-4 before:absolute before:left-3 before:h-full before:w-px before:bg-line">
        {company.positions.map((position, i) => (
          <PositionItem key={i} position={position} />
        ))}
      </div>
    </div>
  );
}

/**
 * The scooter's ride when its role opens: it turns to face down the timeline rail, rides down
 * past the notes, U-turns, rides back up and turns level in its badge. Runs on the icon only
 * (Web Animations API, nothing re-renders) and never under reduced motion.
 *
 * @param badge - The icon's badge; its `svg` is what moves.
 * @param distance - How far down the rail to ride, in px.
 */
function rideScooter(badge: HTMLElement, distance: number) {
  const svg = badge.querySelector("svg");
  if (!svg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // A page-coloured backing hides the rail line behind the scooter while it is out of its badge,
  // and it rides in full ink so the eye can follow it.
  svg.style.background = "var(--background)";
  svg.style.color = "var(--foreground)";
  svg.style.borderRadius = "4px";
  const d = `${Math.max(0, distance)}px`;
  const ride = svg.animate(
    [
      { transform: "translateY(0) rotate(0deg)", easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
      { transform: "translateY(0) rotate(90deg)", offset: 0.12, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
      { transform: `translateY(${d}) rotate(90deg)`, offset: 0.46, easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
      { transform: `translateY(${d}) rotate(270deg)`, offset: 0.58, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
      { transform: "translateY(0) rotate(270deg)", offset: 0.9, easing: "cubic-bezier(0.3, 0, 0.2, 1.4)" },
      { transform: "translateY(0) rotate(360deg)" },
    ],
    { duration: 1800 },
  );
  const reset = () => {
    svg.style.background = "";
    svg.style.color = "";
    svg.style.borderRadius = "";
  };
  ride.onfinish = reset;
  ride.oncancel = reset;
}

const EASE = "cubic-bezier(0.3, 0, 0.2, 1)";

/**
 * A short moment on a role's icon when the role opens: the scooter rides the rail, the handshake
 * shakes once, the cap is tossed and lands, the server's lights blink in turn, the checklist writes
 * itself and the chip throws a solder spark. Web Animations only (nothing re-renders), each under
 * a second except the scooter's ride, and none under reduced motion.
 *
 * @param kind - The role's icon kind.
 * @param badge - The icon's badge; its `svg` is what moves.
 * @param distance - For the scooter: how far down the rail to ride, in px.
 */
function playRoleMoment(kind: ExperiencePosition["kind"], badge: HTMLElement, distance: number) {
  const svg = badge.querySelector("svg");
  if (!svg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  switch (kind) {
    case "scooter":
      rideScooter(badge, distance);
      return;
    case "handshake":
      svg.animate(
        [
          { transform: "rotate(0deg) translateY(0)" },
          { transform: "rotate(-12deg) translateY(-1px)" },
          { transform: "rotate(10deg) translateY(1px)" },
          { transform: "rotate(-6deg) translateY(-0.5px)" },
          { transform: "rotate(0deg) translateY(0)" },
        ],
        { duration: 520, easing: "ease-in-out" },
      );
      return;
    case "grad":
      svg.animate(
        [
          { transform: "translateY(0) rotate(0deg) scale(1, 1)", easing: "cubic-bezier(0.2, 0.6, 0.35, 1)" },
          { transform: "translateY(-16px) rotate(-200deg) scale(1, 1)", offset: 0.42, easing: "cubic-bezier(0.55, 0, 0.8, 0.4)" },
          { transform: "translateY(0) rotate(-360deg) scale(1.1, 0.85)", offset: 0.82, easing: EASE },
          { transform: "translateY(0) rotate(-360deg) scale(1, 1)" },
        ],
        { duration: 760 },
      );
      return;
    case "server": {
      const green = getComputedStyle(badge).getPropertyValue("--color-led-green").trim() || "#22c55e";
      badge.querySelectorAll<SVGElement>("[data-led]").forEach((led, i) =>
        led.animate(
          // Hard on/off like a real status light: each keyframe holds until the next.
          [
            { stroke: "currentColor", strokeWidth: "2", easing: "steps(1, end)" },
            { stroke: green, strokeWidth: "4", offset: 0.15, easing: "steps(1, end)" },
            { stroke: "currentColor", strokeWidth: "2", offset: 0.4, easing: "steps(1, end)" },
            { stroke: green, strokeWidth: "4", offset: 0.6, easing: "steps(1, end)" },
            { stroke: "currentColor", strokeWidth: "2" },
          ],
          { duration: 760, delay: i * 180 },
        ),
      );
      return;
    }
    case "clipboard":
      badge.querySelectorAll<SVGPathElement>("[data-list-line]").forEach((line, i) =>
        line.animate(
          [
            { strokeDasharray: "4 4", strokeDashoffset: "4" },
            { strokeDasharray: "4 4", strokeDashoffset: "0" },
          ],
          { duration: 220, delay: 80 + i * 200, easing: "ease-out", fill: "backwards" },
        ),
      );
      return;
    case "chip": {
      svg.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], {
        duration: 320,
        easing: EASE,
      });
      // Four sparks off the board in solder orange, removed when they fade.
      [-60, -20, 25, 70].forEach((angle, i) => {
        const spark = document.createElement("span");
        spark.setAttribute("aria-hidden", "true");
        spark.style.cssText =
          "position:absolute;left:50%;top:50%;width:2px;height:2px;margin:-1px;border-radius:9999px;background:#D9711F;pointer-events:none";
        badge.appendChild(spark);
        const rad = ((angle - 90) * Math.PI) / 180;
        const reach = 13 + (i % 2) * 4;
        spark
          .animate(
            [
              { transform: "translate(0, 0) scale(1.4)", opacity: 1 },
              { transform: `translate(${Math.cos(rad) * reach}px, ${Math.sin(rad) * reach}px) scale(0.6)`, opacity: 0 },
            ],
            { duration: 420, delay: 60 + i * 30, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "backwards" },
          )
          .finished.finally(() => spark.remove());
      });
      return;
    }
  }
}

function PositionItem({ position }: { position: ExperiencePosition }) {
  const hasNotes = position.notes.length > 0;
  const [open, setOpen] = useState(position.expanded ?? false);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);
  // Two bullets carry the role; the rest is a tap away (and on the resume).
  const [showAll, setShowAll] = useState(false);
  const visibleNotes = showAll ? position.notes : position.notes.slice(0, 2);
  const hiddenNotes = position.notes.length - visibleNotes.length;
  const Icon = KIND_ICON[position.kind];
  const duration = formatDuration(position.period);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          if (!hasNotes) return;
          setOpen(!open);
          // Opening a role plays its icon's moment (the scooter rides to the end of the notes).
          if (!open && badgeRef.current && notesRef.current) {
            const below = e.currentTarget.getBoundingClientRect().bottom - badgeRef.current.getBoundingClientRect().bottom;
            playRoleMoment(position.kind, badgeRef.current, below + notesRef.current.scrollHeight - 8);
          }
        }}
        aria-expanded={hasNotes ? open : undefined}
        disabled={!hasNotes}
        className="group -mx-2 block w-full rounded-lg px-2 py-1 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-muted/40"
      >
        <div className="mb-1 flex items-start gap-3">
          <span ref={badgeRef} className="relative z-1 flex size-6 shrink-0 items-center justify-center rounded-md border border-muted-foreground/15 bg-muted ring-1 ring-line ring-offset-1 ring-offset-background [&_svg]:size-4 [&_svg]:text-muted-foreground">
            <Icon />
          </span>

          <h4 className="flex-1 text-base font-medium text-balance">
            {position.title}
          </h4>

          {hasNotes && (
            <ChevronDown
              className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
            />
          )}
        </div>

        <div className="flex items-center gap-2 pl-9 font-mono text-xs text-muted-foreground">
          {position.employmentType && (
            <>
              <span>{position.employmentType}</span>
              <span className="h-3 w-px bg-border" />
            </>
          )}
          <span className="tabular-nums">{position.period}</span>
          {duration && (
            <>
              <span className="h-3 w-px bg-border" />
              <span className="tabular-nums">{duration}</span>
            </>
          )}
        </div>
      </button>

      {/* CSS-only collapse: 0fr → 1fr animates height with no JS measurement */}
      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div ref={notesRef} className="overflow-hidden">
          <ul className="space-y-1.5 pt-2 pl-9">
            {visibleNotes.map((note, ni) => (
              <li
                key={ni}
                className="text-sm leading-relaxed text-muted-foreground before:mr-2 before:text-foreground/30 before:content-['—']"
              >
                {note}
              </li>
            ))}
            {hiddenNotes > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="cursor-pointer text-xs font-medium text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
                >
                  {hiddenNotes} more
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>

      {position.projects && position.projects.length > 0 && (
        // What the role produced: one small card per project, picture first.
        <ul className="grid gap-2 pt-3 pl-9 sm:grid-cols-2">
          {position.projects.map((project) => {
            const external = project.href.startsWith("http");
            return (
              <li key={project.href}>
                <Link
                  href={project.href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group/project flex h-full items-center gap-3 rounded-lg border border-line bg-background p-1.5 pr-3 transition-colors hover:border-border hover:bg-muted/50"
                >
                  <Image
                    src={project.image}
                    alt=""
                    width={192}
                    height={108}
                    sizes="96px"
                    className="aspect-video w-24 shrink-0 rounded-md border border-line object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      {project.name}
                      {project.status && (
                        <span className="rounded-full border border-line px-1.5 py-px text-[10px] font-normal text-muted-foreground">
                          {project.status}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{project.blurb}</span>
                  </span>
                  <span aria-hidden className="text-muted-foreground transition-transform group-hover/project:translate-x-0.5">
                    {external ? "↗" : "→"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {position.skills && position.skills.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 pt-3 pl-9">
          {position.skills.map((skill) => (
            <li key={skill}>
              <span className="inline-flex items-center rounded-md border bg-muted/50 px-1.5 py-0.5 text-xs text-muted-foreground">
                {skill}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ChevronDown({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// Derives a "Ny" chip from clean year ranges ("2023 — 2025", "2024 — present").
// Narrative periods ("before the move") yield "" and simply show no duration.
function formatDuration(period: string): string {
  const m = period.match(/(\d{4})\s*—\s*(\d{4}|present)/i);
  if (!m) return "";
  const start = parseInt(m[1], 10);
  const end =
    m[2].toLowerCase() === "present"
      ? new Date().getFullYear()
      : parseInt(m[2], 10);
  const years = end - start;
  return years > 0 ? `${years}y` : "";
}
