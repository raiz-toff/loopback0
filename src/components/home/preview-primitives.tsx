"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { PreviewCard } from "@base-ui/react/preview-card";

export const MINIMAL_PEEK_SURFACE =
  "z-50 w-56 overflow-hidden rounded-lg bg-popover backdrop-blur-md p-1.5 text-card-foreground ring-1 ring-foreground/10 dark:ring-white/12 shadow-md outline-none transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0";

const DEFAULT_SIDE_OFFSET: PreviewCard.Positioner.Props["sideOffset"] = ({
  side,
}) => (side === "right" || side === "left" ? 36 : 10);

const FINE_HOVER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribeFineHover(onChange: () => void) {
  const mq = window.matchMedia(FINE_HOVER_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getFineHoverSnapshot() {
  return window.matchMedia(FINE_HOVER_QUERY).matches;
}

/**
 * Link row trigger that renders a direct `<Link>` on touch devices (preventing
 * mobile focus-triggered popups from eating the first tap) and mounts the side
 * `PreviewCard` only on fine-pointer hover devices.
 */
export function LinkPreview({
  href,
  external,
  className,
  popup,
  popupClassName = MINIMAL_PEEK_SURFACE,
  sideOffset = DEFAULT_SIDE_OFFSET,
  children,
}: {
  href: string;
  external?: boolean;
  className?: string;
  popup: ReactNode;
  popupClassName?: string;
  sideOffset?: PreviewCard.Positioner.Props["sideOffset"];
  children: ReactNode;
}) {
  const canHover = useSyncExternalStore(
    subscribeFineHover,
    getFineHoverSnapshot,
    () => false
  );

  if (!canHover) {
    return (
      <Link
        href={href}
        {...(external ? { target: "_blank", rel: "noopener" } : {})}
        className={className}
      >
        {children}
      </Link>
    );
  }

  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger
        delay={180}
        closeDelay={120}
        render={
          <Link
            href={href}
            {...(external ? { target: "_blank", rel: "noopener" } : {})}
            className={className}
          />
        }
      >
        {children}
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner
          side="right"
          align="center"
          sideOffset={sideOffset}
          collisionPadding={8}
          className="z-50"
        >
          <PreviewCard.Popup className={popupClassName}>
            {popup}
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}

/**
 * Zero-duplication minimal peek card: concentric 7.2px outer -> 4.3px inner thumbnail.
 */
export function MinimalPeekCard({
  cover,
  coverDark,
  note,
  caption,
}: {
  cover?: string;
  coverDark?: string;
  note?: string;
  caption?: string;
}) {
  return (
    <div className="text-left font-sans">
      {cover ? (
        <div className="overflow-hidden rounded-sm bg-muted/40">
          <Image
            src={cover}
            alt=""
            width={448}
            height={252}
            sizes="212px"
            className={
              coverDark
                ? "aspect-video w-full object-cover outline-1 -outline-offset-1 outline-black/10 dark:hidden"
                : "aspect-video w-full object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            }
          />
          {coverDark ? (
            <Image
              src={coverDark}
              alt=""
              width={448}
              height={252}
              sizes="212px"
              className="hidden aspect-video w-full object-cover outline-1 -outline-offset-1 outline-white/10 dark:block"
            />
          ) : null}
        </div>
      ) : null}

      {note ? (
        <p className="line-clamp-3 px-1.5 pt-2 pb-1 text-xs leading-relaxed text-foreground/90">
          {note}
        </p>
      ) : null}

      {caption ? (
        <div className="px-1.5 pt-1.5 pb-0.5 font-mono text-[11px] text-muted-foreground">
          {caption}
        </div>
      ) : null}
    </div>
  );
}
