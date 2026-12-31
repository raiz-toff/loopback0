"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Link2,
  MapPin,
  X,
} from "lucide-react";
import { useHideBottomNav } from "@/components/bottom-nav/context";
import Tooltip from "@/components/tooltip";
import { useClickSound } from "@/hooks/use-click-sound";
import { cn } from "@/lib/cn";
import type { GalleryPhoto } from "@/lib/gallery/types";

export type DarkroomLightboxProps = {
  photos: GalleryPhoto[];
  activeIndex: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onJumpToMap?: (photoId: string) => void;
};

function formatCoordinates(lat: number, lng: number, altitude?: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  const base = `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
  return altitude !== undefined ? `${base} · ${altitude}m` : base;
}

function formatExifLine(photo: GalleryPhoto): string[] {
  const e = photo.exif;
  if (!e) return [];
  return [
    e.camera,
    e.lens,
    e.focalLength && e.lens?.includes(e.focalLength) ? undefined : e.focalLength,
    e.aperture,
    e.shutter,
    e.iso,
  ].filter((v): v is string => Boolean(v));
}

export function DarkroomLightbox({
  photos,
  activeIndex,
  onIndexChange,
  onClose,
  onJumpToMap,
}: DarkroomLightboxProps) {
  const isOpen = activeIndex !== null && photos.length > 0;
  useHideBottomNav(isOpen);
  const [click] = useClickSound();
  const [showMeta, setShowMeta] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const safeIndex =
    activeIndex !== null && photos.length > 0
      ? ((activeIndex % photos.length) + photos.length) % photos.length
      : 0;
  const photo = isOpen ? photos[safeIndex] : null;
  const isFullLoaded = Boolean(photo && loadedSrc === photo.fullSrc);
  const copied = Boolean(photo && copiedId === photo.id);

  const goPrev = useCallback(() => {
    if (photos.length <= 1) return;
    click();
    onIndexChange((safeIndex - 1 + photos.length) % photos.length);
  }, [click, onIndexChange, photos.length, safeIndex]);

  const goNext = useCallback(() => {
    if (photos.length <= 1) return;
    click();
    onIndexChange((safeIndex + 1) % photos.length);
  }, [click, onIndexChange, photos.length, safeIndex]);

  const handleClose = useCallback(() => {
    click();
    onClose();
  }, [click, onClose]);

  const handleCopyFrameLink = useCallback(async () => {
    if (!photo) return;
    click();
    const url = `${window.location.origin}/gallery#frame=${encodeURIComponent(photo.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(photo.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === photo.id ? null : curr));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  }, [click, photo]);

  // Keyboard navigation: Left / Right / Home / End / i (toggle EXIF) / Esc
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "Home") {
        e.preventDefault();
        onIndexChange(0);
      } else if (e.key === "End") {
        e.preventDefault();
        onIndexChange(photos.length - 1);
      } else if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        setShowMeta((v) => !v);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [goNext, goPrev, handleClose, isOpen, onIndexChange, photos.length]);

  // Keep the active thumbnail centered in the filmstrip
  useEffect(() => {
    if (!isOpen || !showMeta) return;
    const strip = filmstripRef.current;
    const activeThumb = strip?.querySelector<HTMLElement>(
      `[data-film-index="${safeIndex}"]`,
    );
    activeThumb?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [isOpen, safeIndex, showMeta]);

  // Preload adjacent frames for instant darkroom stepping
  useEffect(() => {
    if (!isOpen || photos.length <= 1) return;
    const neighbors = [
      photos[(safeIndex + 1) % photos.length],
      photos[(safeIndex - 1 + photos.length) % photos.length],
    ];
    for (const n of neighbors) {
      if (!n) continue;
      const img = new window.Image();
      img.src = n.fullSrc;
    }
  }, [isOpen, photos, safeIndex]);

  if (!isOpen || !photo) return null;

  const exifItems = formatExifLine(photo);
  const padWidth = Math.max(2, String(photos.length).length);
  const counterLabel = `${String(safeIndex + 1).padStart(padWidth, "0")} / ${String(
    photos.length,
  ).padStart(padWidth, "0")}`;
  const headerMeta = [photo.location, photo.date].filter(Boolean).join(" · ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photograph darkroom viewer"
      onContextMenu={(e) => e.preventDefault()}
      className="dark fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col justify-between bg-neutral-950/96 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-foreground backdrop-blur-md select-none sm:px-6"
    >
      {/* ── Top Technical Bar ── */}
      <header className="z-20 flex h-11 shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs text-muted-foreground tabular-nums">
          <span className="rounded-sm bg-white/8 px-1.5 py-0.5 text-foreground ring-1 ring-white/10">
            {counterLabel}
          </span>
          {headerMeta && (
            <span className="truncate text-neutral-400">{headerMeta}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Tooltip
            label={copied ? "Link copied" : "Copy frame link"}
            side="bottom"
            align="end"
          >
            <button
              type="button"
              onClick={handleCopyFrameLink}
              aria-label="Copy direct link to frame"
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              {copied ? (
                <Check className="size-3.5 text-white" />
              ) : (
                <Link2 className="size-3.5" />
              )}
            </button>
          </Tooltip>

          <Tooltip
            label={showMeta ? "Hide EXIF & strip" : "Show EXIF & strip"}
            shortcut="I"
            side="bottom"
            align="end"
          >
            <button
              type="button"
              onClick={() => {
                click();
                setShowMeta((v) => !v);
              }}
              aria-label="Toggle EXIF and filmstrip"
              aria-pressed={showMeta}
              className={cn(
                "inline-flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors",
                showMeta
                  ? "bg-white/12 text-white"
                  : "text-neutral-400 hover:bg-white/10 hover:text-white",
              )}
            >
              <Info className="size-3.5" />
            </button>
          </Tooltip>

          <Tooltip label="Close" shortcut="Esc" side="bottom" align="end">
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close viewer"
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </Tooltip>
        </div>
      </header>

      {/* ── Main Uncropped Print Stage (Zero Ambient Blur Glow) ── */}
      <div
        onClick={handleClose}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta =
            (e.changedTouches[0]?.clientX ?? touchStartX.current) -
            touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) > 44) {
            if (delta > 0) goPrev();
            else goNext();
          }
        }}
        className="relative my-2 flex min-h-0 flex-1 items-center justify-center"
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous photograph"
            className="absolute left-0 z-20 hidden size-8 cursor-pointer items-center justify-center rounded-md bg-white/8 text-neutral-300 ring-1 ring-white/12 transition-colors hover:bg-white/16 hover:text-white active:scale-95 sm:inline-flex"
          >
            <ChevronLeft className="size-4" />
          </button>
        )}

        <figure
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-full max-w-full items-center justify-center sm:px-12"
        >
          {/* Low-res cached thumb + shimmer skeleton stays visible until full-res darkroom print finishes decoding */}
          {!isFullLoaded && (
            <div
              aria-hidden
              style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
              className="gallery-skeleton relative flex max-h-[calc(100dvh-13rem)] max-w-full items-center justify-center overflow-hidden rounded-xs ring-1 ring-white/10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.thumbSrc}
                alt=""
                draggable={false}
                className="max-h-[calc(100dvh-13rem)] w-auto max-w-full object-contain opacity-60 blur-[1px]"
              />
            </div>
          )}

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={photo.fullSrc}
            src={photo.fullSrc}
            alt={photo.alt}
            draggable={false}
            onLoad={() => setLoadedSrc(photo.fullSrc)}
            className={cn(
              " w-auto max-w-full rounded-xs object-contain ring-1 ring-white/12 transition-opacity duration-200",
              showMeta
                ? "max-h-[calc(100dvh-13.5rem)]"
                : "max-h-[calc(100dvh-5.5rem)]",
              isFullLoaded ? "opacity-100" : "absolute opacity-0",
            )}
          />
        </figure>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next photograph"
            className="absolute right-0 z-20 hidden size-8 cursor-pointer items-center justify-center rounded-md bg-white/8 text-neutral-300 ring-1 ring-white/12 transition-colors hover:bg-white/16 hover:text-white active:scale-95 sm:inline-flex"
          >
            <ChevronRight className="size-4" />
          </button>
        )}
      </div>

      {/* ── Bottom EXIF Strip & Contact-Sheet Filmstrip ── */}
      {showMeta ? (
        <footer className="z-20 mx-auto flex w-full max-w-3xl shrink-0 flex-col items-center gap-2.5">
          {(photo.caption || exifItems.length > 0 || photo.geo) && (
            <div className="flex flex-col items-center gap-1 text-center">
              {photo.caption && (
                <p className="max-w-xl text-pretty text-xs text-neutral-200 sm:text-[13px]">
                  {photo.caption}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-neutral-400 tabular-nums">
                {exifItems.length > 0 && (
                  <span>{exifItems.join("  ·  ")}</span>
                )}
                {photo.geo && (
                  <button
                    type="button"
                    onClick={() => {
                      click();
                      onJumpToMap?.(photo.id);
                    }}
                    title="View on photo map"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-sm bg-white/8 px-1.5 py-0.5 text-[10.5px] text-neutral-300 ring-1 ring-white/10 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <MapPin className="size-3 shrink-0" />
                    <span>
                      {formatCoordinates(
                        photo.geo.lat,
                        photo.geo.lng,
                        photo.geo.altitude,
                      )}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {photos.length > 1 && (
            <div
              ref={filmstripRef}
              className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto px-2 py-1"
            >
              {photos.map((item, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-film-index={idx}
                    onClick={() => {
                      click();
                      onIndexChange(idx);
                    }}
                    aria-label={`View frame ${idx + 1}`}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "relative h-9 shrink-0 cursor-pointer overflow-hidden rounded-xs transition-[opacity,transform] duration-150",
                      active
                        ? "opacity-100 ring-1 ring-white"
                        : "opacity-40 hover:opacity-75",
                    )}
                    style={{
                      aspectRatio: `${Math.max(0.65, Math.min(1.6, item.width / item.height))}`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumbSrc}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="size-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </footer>
      ) : (
        <div className="h-2 shrink-0" aria-hidden />
      )}
    </div>
  );
}
