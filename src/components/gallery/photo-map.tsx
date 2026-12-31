"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import {
  LngLatBounds,
  Map as MapLibreMap,
  setWorkerUrl,
} from "maplibre-gl";
import { Maximize2, Minus, Plus } from "lucide-react";

// Turbopack rewrites `import.meta.url` to `/_next/static/chunks/...`, breaking
// MapLibre v6's relative `./maplibre-gl-worker.mjs` lookup. Point directly at
// the version-synced standalone worker copied into `public/vendor/`.
setWorkerUrl("/vendor/maplibre-gl-worker.js");
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Tooltip from "@/components/tooltip";
import { useClickSound } from "@/hooks/use-click-sound";
import type { GalleryPhoto } from "@/lib/gallery/types";

type MappedEntry = {
  photo: GalleryPhoto;
  index: number;
  lat: number;
  lng: number;
};

type PinCluster = {
  key: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
  entries: MappedEntry[];
};

function getMonochromeStyleUrl(dark: boolean): string {
  return dark
    ? "https://tiles.openfreemap.org/styles/dark"
    : "https://tiles.openfreemap.org/styles/positron";
}

export function PhotoMap({
  photos,
  focusPhotoId,
  onOpenPhoto,
}: {
  photos: GalleryPhoto[];
  focusPhotoId?: string | null;
  onOpenPhoto: (filteredIndex: number) => void;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [click] = useClickSound();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const appliedDarkRef = useRef<boolean>(isDark);
  const [mapReady, setMapReady] = useState(false);
  const [clusters, setClusters] = useState<PinCluster[]>([]);

  const mapped = useMemo<MappedEntry[]>(() => {
    const out: MappedEntry[] = [];
    photos.forEach((photo, index) => {
      if (photo.geo) {
        out.push({
          photo,
          index,
          lat: photo.geo.lat,
          lng: photo.geo.lng,
        });
      }
    });
    return out;
  }, [photos]);

  // Project geo points to screen pixels and group overlapping pins within 54px
  const recomputeClusters = useCallback(() => {
    const map = mapRef.current;
    const container = containerRef.current;
    if (!map || !container) return;

    const w = container.clientWidth;
    const h = container.clientHeight;
    const pad = 64;
    const cellRadiusSq = 54 * 54;
    const next: PinCluster[] = [];

    for (const entry of mapped) {
      const pt = map.project([entry.lng, entry.lat]);
      if (pt.x < -pad || pt.y < -pad || pt.x > w + pad || pt.y > h + pad) {
        continue;
      }

      let target: PinCluster | undefined;
      for (const c of next) {
        const dx = pt.x - c.x;
        const dy = pt.y - c.y;
        if (dx * dx + dy * dy <= cellRadiusSq) {
          target = c;
          break;
        }
      }

      if (target) {
        const n = target.entries.length;
        target.x = (target.x * n + pt.x) / (n + 1);
        target.y = (target.y * n + pt.y) / (n + 1);
        target.lat = (target.lat * n + entry.lat) / (n + 1);
        target.lng = (target.lng * n + entry.lng) / (n + 1);
        target.entries.push(entry);
      } else {
        next.push({
          key: entry.photo.id,
          x: pt.x,
          y: pt.y,
          lat: entry.lat,
          lng: entry.lng,
          entries: [entry],
        });
      }
    }

    setClusters(next);
  }, [mapped]);

  const fitAllPins = useCallback(
    (animate = true) => {
      const map = mapRef.current;
      if (!map) return;

      if (mapped.length === 0) {
        map.jumpTo({ center: [12, 31], zoom: 1.45 });
        return;
      }

      if (mapped.length === 1) {
        const single = mapped[0];
        if (animate) {
          map.easeTo({
            center: [single.lng, single.lat],
            zoom: 12.5,
            duration: 500,
          });
        } else {
          map.jumpTo({ center: [single.lng, single.lat], zoom: 12.5 });
        }
        return;
      }

      const bounds = new LngLatBounds(
        [mapped[0].lng, mapped[0].lat],
        [mapped[0].lng, mapped[0].lat],
      );
      for (const m of mapped) {
        bounds.extend([m.lng, m.lat]);
      }

      map.fitBounds(bounds, {
        padding: { top: 56, bottom: 56, left: 56, right: 56 },
        maxZoom: 13.5,
        duration: animate ? 500 : 0,
      });
    },
    [mapped],
  );

  // Initialize MapLibre instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = new MapLibreMap({
      container: el,
      style: getMonochromeStyleUrl(isDark),
      center: [12, 31],
      zoom: 1.45,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });

    mapRef.current = map;

    const onSync = () => recomputeClusters();
    map.on("load", () => {
      setMapReady(true);
      onSync();
    });
    map.on("move", onSync);
    map.on("resize", onSync);

    return () => {
      mapRef.current = null;
      setMapReady(false);
      map.remove();
    };
    // Theme updates are handled smoothly in the effect below without recreating WebGL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap monochrome basemap tiles cleanly only when Light / Dark theme actually changes
  useEffect(() => {
    if (appliedDarkRef.current === isDark) return;
    appliedDarkRef.current = isDark;
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(getMonochromeStyleUrl(isDark));
  }, [isDark]);

  // Re-project pins & fit bounds whenever the filtered photo set changes
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;

    if (focusPhotoId) {
      const target = mapped.find((m) => m.photo.id === focusPhotoId);
      if (target) {
        map.easeTo({
          center: [target.lng, target.lat],
          zoom: 14,
          duration: 550,
        });
        recomputeClusters();
        return;
      }
    }

    fitAllPins(false);
    recomputeClusters();
  }, [fitAllPins, focusPhotoId, mapReady, mapped, recomputeClusters]);

  const handleClusterClick = (cluster: PinCluster) => {
    click();
    const map = mapRef.current;
    if (cluster.entries.length === 1) {
      onOpenPhoto(cluster.entries[0].index);
      return;
    }
    if (!map) return;

    const bounds = new LngLatBounds(
      [cluster.entries[0].lng, cluster.entries[0].lat],
      [cluster.entries[0].lng, cluster.entries[0].lat],
    );
    let sameSpot = true;
    for (const e of cluster.entries) {
      if (
        Math.abs(e.lat - cluster.entries[0].lat) > 0.0002 ||
        Math.abs(e.lng - cluster.entries[0].lng) > 0.0002
      ) {
        sameSpot = false;
      }
      bounds.extend([e.lng, e.lat]);
    }

    if (sameSpot || map.getZoom() >= 16.5) {
      // Exact same GPS spot at max street zoom -> open the top frame in darkroom
      onOpenPhoto(cluster.entries[0].index);
      return;
    }

    map.fitBounds(bounds, {
      padding: 72,
      maxZoom: Math.min(17, map.getZoom() + 3.5),
      duration: 450,
    });
  };

  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-lg bg-muted ring-1 ring-foreground/10 sm:h-[520px] dark:ring-white/10">
      {/* Shimmer skeleton until WebGL canvas finishes initial paint */}
      {!mapReady && (
        <div aria-hidden className="gallery-skeleton absolute inset-0 z-10" />
      )}

      {/* Desaturated 100% pure-neutral monochrome MapLibre canvas */}
      <div
        ref={containerRef}
        className="size-full [&_.maplibregl-canvas]:grayscale [&_.maplibregl-canvas]:contrast-[1.04]"
      />

      {/* Custom Mira Thumbnail & Cluster Pins */}
      {mapReady && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {clusters.map((cluster) => {
            const lead = cluster.entries[0].photo;
            const count = cluster.entries.length;
            const label =
              count > 1
                ? `${count} frames${lead.location ? ` · ${lead.location}` : ""}`
                : lead.location || lead.caption || lead.categoryLabel;

            return (
              <button
                key={`${cluster.key}-${count}`}
                type="button"
                onClick={() => handleClusterClick(cluster)}
                aria-label={label}
                style={{
                  transform: `translate3d(${Math.round(cluster.x)}px, ${Math.round(cluster.y)}px, 0) translate(-50%, -50%)`,
                }}
                className="group pointer-events-auto absolute top-0 left-0 cursor-pointer outline-none focus-visible:z-30 hover:z-30"
              >
                {/* Stacked backing frame when cluster has multiple photos */}
                {count > 1 && (
                  <span
                    aria-hidden
                    className="absolute inset-0 translate-x-1 -translate-y-1 rounded-md bg-card ring-1 ring-foreground/20 dark:ring-white/25"
                  />
                )}

                <span className="relative block size-11 overflow-hidden rounded-md bg-card p-0.5 shadow-md ring-1 ring-foreground/25 transition-transform duration-150 group-hover:scale-108 group-focus-visible:ring-2 group-focus-visible:ring-ring dark:ring-white/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={lead.thumbSrc}
                    alt=""
                    draggable={false}
                    className="size-full rounded-sm object-cover select-none"
                  />
                </span>

                {/* Compact 4.32px Mira count badge on clusters */}
                {count > 1 && (
                  <span className="absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-foreground px-1 font-mono text-[10px] font-medium text-background tabular-nums shadow-xs ring-1 ring-background">
                    {count}
                  </span>
                )}

                {/* Center square PCB via registration dot underneath pin */}
                <span
                  aria-hidden
                  className="mx-auto mt-1 block size-[5px] border border-background bg-foreground shadow-xs"
                />

                {/* Hover label */}
                {label && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-sm bg-foreground px-2 py-1 font-mono text-[10px] whitespace-nowrap text-background opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100"
                  >
                    {label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Top-Left Mapped Frame Counter */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-1.5 rounded-md bg-background/88 px-2.5 py-1 font-mono text-[11px] text-foreground tabular-nums shadow-xs ring-1 ring-foreground/10 backdrop-blur-md dark:ring-white/12">
        <span className="size-[5px] bg-foreground" aria-hidden />
        <span>
          {mapped.length} of {photos.length} mapped
        </span>
      </div>

      {/* Top-Right Compact Mira Zoom & Fit Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
        <div className="flex flex-col overflow-hidden rounded-md bg-background/88 shadow-xs ring-1 ring-foreground/10 backdrop-blur-md dark:ring-white/12">
          <Tooltip label="Zoom in" side="bottom" align="end">
            <button
              type="button"
              onClick={() => {
                click();
                mapRef.current?.zoomIn({ duration: 220 });
              }}
              aria-label="Zoom in"
              className="inline-flex size-7 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Plus className="size-3.5" />
            </button>
          </Tooltip>
          <span className="h-px w-full bg-border" aria-hidden />
          <Tooltip label="Zoom out" side="bottom" align="end">
            <button
              type="button"
              onClick={() => {
                click();
                mapRef.current?.zoomOut({ duration: 220 });
              }}
              aria-label="Zoom out"
              className="inline-flex size-7 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Minus className="size-3.5" />
            </button>
          </Tooltip>
        </div>

        {mapped.length > 0 && (
          <Tooltip label="Fit all pins" side="bottom" align="end">
            <button
              type="button"
              onClick={() => {
                click();
                fitAllPins(true);
              }}
              aria-label="Fit all photo pins"
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md bg-background/88 text-muted-foreground shadow-xs ring-1 ring-foreground/10 backdrop-blur-md transition-colors hover:bg-muted hover:text-foreground dark:ring-white/12"
            >
              <Maximize2 className="size-3.5" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Helpful floating note when current photos have no GPS metadata yet */}
      {mapReady && mapped.length === 0 && (
        <div className="pointer-events-none absolute inset-x-3 bottom-9 z-20 mx-auto max-w-md rounded-lg bg-background/90 px-3.5 py-2.5 text-center shadow-sm ring-1 ring-foreground/10 backdrop-blur-md dark:ring-white/12">
          <p className="text-xs font-medium text-foreground">
            No GPS pins in this view yet
          </p>
          <p className="mt-0.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
            Phone &amp; camera originals with EXIF GPS pin automatically — or
            add <code>| Patan, Nepal</code> to a photo or subfolder Description
            in Google Drive.
          </p>
        </div>
      )}

      {/* Minimal Attribution */}
      <div className="absolute right-2 bottom-1.5 z-20 rounded-xs bg-background/75 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground backdrop-blur-xs">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-foreground"
        >
          © OpenStreetMap
        </a>
        {" · "}
        <a
          href="https://openfreemap.org"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-foreground"
        >
          OpenFreeMap
        </a>
      </div>
    </div>
  );
}
