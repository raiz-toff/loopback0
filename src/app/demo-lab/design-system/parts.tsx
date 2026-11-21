"use client";

import { useState } from "react";
import { useHideBottomNav } from "@/components/bottom-nav/context";
import { getContactEmail } from "@/lib/contact";
import s from "./ds.module.css";

/** One layer of ridge artwork: a fill colour and a straight-edged polygon. */
export type RidgeLayer = { fill: string; points: string };

/**
 * Layered straight-edged ridges, rear layer first. The design system's only shape.
 *
 * @param props.layers - Ridge layers from back to front.
 * @param props.className - Frame class (sets size, radius and sky colour).
 * @param props.label - Accessible description; omit for decoration.
 * @returns The artwork.
 */
export function Ridges({
  layers,
  className,
  label,
}: {
  layers: RidgeLayer[];
  className?: string;
  label?: string;
}) {
  return (
    <div className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {layers.map((l, i) => (
        <i key={i} className={s.layer} style={{ background: l.fill, clipPath: `polygon(${l.points})` }} />
      ))}
    </div>
  );
}

/**
 * Accent button that asks the server for the email address on click and
 * opens the mail app. The address never sits in the page.
 *
 * @returns The button.
 */
export function EmailButton() {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  return (
    <button
      type="button"
      className={`${s.btn} ${s.accent}`}
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        try {
          const email = await getContactEmail();
          window.location.href = `mailto:${email}`;
          setState("idle");
        } catch {
          setState("error");
        }
      }}
    >
      {state === "error" ? "Could not load the address. Try again." : "Email me"}
    </button>
  );
}

/**
 * Hides the site's phone bottom bar so the demo shows only the design system.
 *
 * @returns Nothing.
 */
export function HideBottomNav() {
  useHideBottomNav(true);
  return null;
}
