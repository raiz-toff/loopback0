"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { LayoutGrid, MapPin } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { HandwrittenArrow } from "@/components/handwritten-note";
import { useClickSound } from "@/hooks/use-click-sound";
import { cn } from "@/lib/cn";
import type { GalleryCategoryTab, GalleryPhoto } from "@/lib/gallery/types";

const DarkroomLightbox = dynamic(
  () => import("./darkroom-lightbox").then((m) => m.DarkroomLightbox),
  { ssr: false },
);

const PhotoMap = dynamic(
  () => import("./photo-map").then((m) => m.PhotoMap),
  {
    ssr: false,
    loading: () => (
      <div
        aria-busy="true"
        aria-label="Loading photo map"
        className="gallery-skeleton h-[440px] w-full rounded-lg ring-1 ring-foreground/10 sm:h-[520px] dark:ring-white/10"
      />
    ),
  },
);

const DESKTOP_MASONRY_QUERY = "(min-width: 640px)";

function subscribeColumns(cb: () => void) {
  const mql = window.matchMedia(DESKTOP_MASONRY_QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function useMasonryColumnCount(): number {
  const isDesktop = useSyncExternalStore(
    subscribeColumns,
    () => window.matchMedia(DESKTOP_MASONRY_QUERY).matches,
    () => true,
  );
  return isDesktop ? 3 : 2;
}

function shortExifBadge(photo: GalleryPhoto): string | undefined {
  const e = photo.exif;
  if (!e) return undefined;
  const parts = [e.focalLength || e.lens, e.aperture].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : e.camera;
}

export function PhotographerGallery({
  photos,
  categories,
}: {
  photos: GalleryPhoto[];
  categories: GalleryCategoryTab[];
}) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [mapFocusId, setMapFocusId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [click] = useClickSound();
  const columnCount = useMasonryColumnCount();

  const filteredPhotos = useMemo(() => {
    if (activeCategory === "all") return photos;
    return photos.filter((p) => p.category === activeCategory);
  }, [activeCategory, photos]);

  const mappedCount = useMemo(
    () => filteredPhotos.filter((p) => Boolean(p.geo)).length,
    [filteredPhotos],
  );

  // Distribute photos left-to-right into the shortest column using each frame's
  // real aspect ratio so chronological order stays top-to-bottom and zero frames crop.
  const columns = useMemo(() => {
    const cols: { item: GalleryPhoto; index: number }[][] = Array.from(
      { length: columnCount },
      () => [],
    );
    const heights = new Array<number>(columnCount).fill(0);

    filteredPhotos.forEach((item, index) => {
      let shortest = 0;
      for (let c = 1; c < columnCount; c++) {
        if (heights[c] < heights[shortest]) shortest = c;
      }
      cols[shortest].push({ item, index });
      const ratio = item.width > 0 ? item.height / item.width : 1;
      const noteWeight = item.caption ? 0.22 : 0;
      heights[shortest] += ratio + 0.08 + noteWeight;
    });

    return cols;
  }, [columnCount, filteredPhotos]);

  const syncHash = useCallback((photoId: string | null) => {
    if (typeof window === "undefined") return;
    const nextUrl = photoId
      ? `${window.location.pathname}#frame=${encodeURIComponent(photoId)}`
      : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  // Sync deep-linked `#frame=<id>` or `#view=map` on load and browser hash navigation
  useEffect(() => {
    const applyHash = () => {
      if (window.location.hash === "#view=map") {
        setViewMode("map");
        return;
      }
      const match = window.location.hash.match(/^#frame=(.+)$/);
      if (!match) return;
      const targetId = decodeURIComponent(match[1]);
      const idx = photos.findIndex((p) => p.id === targetId);
      if (idx >= 0) {
        setActiveCategory("all");
        setLightboxIndex(idx);
      }
    };

    const timer = window.setTimeout(applyHash, 0);
    window.addEventListener("hashchange", applyHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", applyHash);
    };
  }, [photos]);

  const openFrame = useCallback(
    (index: number) => {
      click();
      setLightboxIndex(index);
      const target = filteredPhotos[index];
      if (target) syncHash(target.id);
    },
    [click, filteredPhotos, syncHash],
  );

  const changeFrame = useCallback(
    (nextIndex: number) => {
      setLightboxIndex(nextIndex);
      const target = filteredPhotos[nextIndex];
      if (target) syncHash(target.id);
    },
    [filteredPhotos, syncHash],
  );

  const closeFrame = useCallback(() => {
    setLightboxIndex(null);
    syncHash(null);
  }, [syncHash]);

  const handleJumpToMap = useCallback(
    (photoId: string) => {
      setLightboxIndex(null);
      syncHash(null);
      setMapFocusId(photoId);
      setViewMode("map");
    },
    [syncHash],
  );

  if (photos.length === 0) {
    return (
      <div className="rounded-lg bg-muted/35 px-4 py-12 text-center ring-1 ring-foreground/10 dark:ring-white/10">
        <p className="text-sm font-medium text-foreground">
          No frames in this folder yet
        </p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          Drop photos into your configured Google Drive folder and refresh in
          ~60s.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {/* ── Toolbar: Category Filter Tabs + Mira Grid | Map Switcher ── */}
      <div className="flex items-center justify-between gap-3">
        {categories.length > 1 ? (
          <div
            role="tablist"
            aria-label="Photo collections"
            className="no-scrollbar -mx-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1 py-0.5 pr-4 mask-r-from-[calc(100%-16px)]"
          >
            {categories.map((cat) => {
              const selected = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    click();
                    setActiveCategory(cat.id);
                    setMapFocusId(null);
                    setLightboxIndex(null);
                  }}
                  className={cn(
                    "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      "font-mono text-[11px] tabular-nums",
                      selected
                        ? "text-background/70"
                        : "text-muted-foreground/70",
                    )}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        {/* Compact Mira h-7 Grid | Map Segmented Switcher */}
        <div
          role="group"
          aria-label="Gallery view mode"
          className="inline-flex h-7 shrink-0 items-center rounded-md bg-muted p-0.5 text-muted-foreground"
        >
          <button
            type="button"
            onClick={() => {
              click();
              setMapFocusId(null);
              setViewMode("grid");
            }}
            aria-pressed={viewMode === "grid"}
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              viewMode === "grid"
                ? "bg-background text-foreground shadow-xs ring-1 ring-foreground/8"
                : "hover:text-foreground",
            )}
          >
            <LayoutGrid className="size-3" />
            <span>Grid</span>
          </button>

          <button
            type="button"
            onClick={() => {
              click();
              setViewMode("map");
            }}
            aria-pressed={viewMode === "map"}
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              viewMode === "map"
                ? "bg-background text-foreground shadow-xs ring-1 ring-foreground/8"
                : "hover:text-foreground",
            )}
          >
            <MapPin className="size-3" />
            <span>Map</span>
            {mappedCount > 0 && (
              <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                {mappedCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Active View: Uncropped Masonry Grid OR Interactive Monochrome PhotoMap ── */}
      {viewMode === "map" ? (
        <PhotoMap
          photos={filteredPhotos}
          focusPhotoId={mapFocusId}
          onOpenPhoto={openFrame}
        />
      ) : (
        <div className="grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-3">
          {columns.map((col, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-2.5 sm:gap-3">
              {col.map(({ item, index }) => (
                <MasonryPrintTile
                  key={item.id}
                  photo={item}
                  lead={index === 0}
                  eager={index < 2}
                  onOpen={() => openFrame(index)}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ── Darkroom Lightbox (lazy-loaded on first open) ── */}
      {lightboxIndex !== null ? (
        <DarkroomLightbox
          photos={filteredPhotos}
          activeIndex={lightboxIndex}
          onIndexChange={changeFrame}
          onClose={closeFrame}
          onJumpToMap={handleJumpToMap}
        />
      ) : null}
    </div>
  );
}

function MasonryPrintTile({
  photo,
  lead,
  eager,
  onOpen,
}: {
  photo: GalleryPhoto;
  lead: boolean;
  eager: boolean;
  onOpen: () => void;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = eager || loadedSrc === photo.thumbSrc;
  const isApiStream = photo.thumbSrc.startsWith("/api/");
  const exifBadge = shortExifBadge(photo);
  // Caption renders below the frame with an arrow; hover placard carries location + EXIF only.
  const hoverLabel = photo.location;

  const handleImgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(photo.thumbSrc);
      }
    },
    [photo.thumbSrc],
  );

  return (
    <figure className="group flex flex-col">
      <button
        type="button"
        onClick={onOpen}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={photo.alt}
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        className="relative block w-full cursor-zoom-in overflow-hidden rounded-sm bg-muted/60 text-left ring-1 ring-foreground/10 outline-none transition-[transform,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] dark:ring-white/10"
      >
        {/* Pure-neutral shimmer skeleton shown on lazy below-fold prints until decoded */}
        {!loaded && (
          <div
            aria-hidden
            className="gallery-skeleton pointer-events-none absolute inset-0 z-0"
          />
        )}

        {isApiStream ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            ref={handleImgRef}
            src={photo.thumbSrc}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading={eager ? "eager" : "lazy"}
            decoding={lead ? "sync" : "async"}
            fetchPriority={lead ? "high" : "auto"}
            draggable={false}
            onLoad={() => setLoadedSrc(photo.thumbSrc)}
            onError={() => setLoadedSrc(photo.thumbSrc)}
            className={cn(
              "relative z-1 size-full object-cover transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] select-none [@media(hover:hover)]:group-hover:scale-[1.015]",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        ) : (
          <Image
            src={photo.thumbSrc}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            sizes="(max-width: 640px) 46vw, 232px"
            preload={lead}
            loading={lead ? undefined : eager ? "eager" : "lazy"}
            fetchPriority={lead ? "high" : "auto"}
            draggable={false}
            onLoad={() => setLoadedSrc(photo.thumbSrc)}
            onError={() => setLoadedSrc(photo.thumbSrc)}
            className={cn(
              "relative z-1 size-full object-cover transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] select-none [@media(hover:hover)]:group-hover:scale-[1.015]",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        )}

        {/* Quiet darkroom hover placard (location & camera specs only) */}
        {loaded && (hoverLabel || exifBadge) && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 z-2 flex items-end justify-between gap-2 bg-linear-to-t from-black/72 via-black/28 to-transparent px-2.5 pt-6 pb-2 opacity-0 transition-opacity duration-200 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:none)]:hidden"
          >
            <span className="truncate text-[11px] font-medium text-white/92">
              {hoverLabel}
            </span>
            {exifBadge && (
              <span className="shrink-0 font-mono text-[10px] text-white/75 tabular-nums">
                {exifBadge}
              </span>
            )}
          </div>
        )}
      </button>

      {photo.caption && (
        <figcaption
          onClick={onOpen}
          className="mt-1.5 mb-1 flex cursor-pointer items-start gap-1 px-0.5 text-muted-foreground transition-colors duration-150 group-hover:text-foreground"
        >
          <HandwrittenArrow className="size-4 shrink-0 -translate-y-0.5 -scale-y-100 text-muted-foreground/75 transition-colors duration-150 group-hover:text-foreground" />
          <span className="line-clamp-3 font-handwritten text-[16px] leading-[1.15] sm:text-[17px]">
            {photo.caption}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
