import SiteFooter from "@/components/site-footer";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";

const SKELETON_COLUMNS = [
  ["4 / 5", "4 / 3", "3 / 4", "1 / 1"],
  ["3 / 2", "3 / 4", "4 / 5", "4 / 3"],
  ["3 / 4", "1 / 1", "3 / 2", "4 / 5"],
];

export default function GalleryLoading() {
  return (
    <div className="flex flex-1 flex-col">
      <SignalRail>
        <main
          aria-busy="true"
          aria-label="Loading gallery photographs"
          className="w-full flex-1 px-4 pt-8 pb-16 sm:px-7 sm:pt-11"
        >
          <header className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h1 className="heading-serif text-balance text-3xl text-foreground sm:text-4xl">
                Gallery
              </h1>
              <p className="mt-2 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground">
                Ridge trails in the Kathmandu Valley, streets in Toronto, and
                frames kept along the way.
              </p>
            </div>

            <div className="gallery-skeleton h-4 w-28 rounded-sm ring-1 ring-foreground/6" />
          </header>

          <SignalDivider className="mt-6 mb-5" />

          <div className="flex w-full flex-col gap-5">
            {/* Category Tab Skeletons */}
            <div className="flex items-center gap-1.5 overflow-hidden py-0.5">
              {[56, 68, 64, 96, 68, 88].map((w, idx) => (
                <div
                  key={idx}
                  style={{ width: `${w}px` }}
                  className="gallery-skeleton h-7 shrink-0 rounded-md ring-1 ring-foreground/6"
                />
              ))}
            </div>

            {/* Uncropped Masonry Skeleton Columns */}
            <div className="grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-3">
              {SKELETON_COLUMNS.map((ratios, colIdx) => (
                <div
                  key={colIdx}
                  className={
                    colIdx === 2
                      ? "hidden flex-col gap-2.5 sm:flex sm:gap-3"
                      : "flex flex-col gap-2.5 sm:gap-3"
                  }
                >
                  {ratios.map((ratio, idx) => (
                    <div
                      key={idx}
                      style={{ aspectRatio: ratio }}
                      className="gallery-skeleton w-full rounded-sm ring-1 ring-foreground/10 dark:ring-white/10"
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </main>

        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}
