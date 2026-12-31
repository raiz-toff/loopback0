import type { Metadata } from "next";
import SiteFooter from "@/components/site-footer";
import { PhotographerGallery } from "@/components/gallery/photographer-gallery";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";
import { loadGalleryCatalog } from "@/lib/gallery/drive";
import { siteOpenGraph, siteTwitter } from "@/lib/site-metadata";

export const revalidate = 60;

const description =
  "Photographs from ridge trails in the Kathmandu Valley, streets in Toronto, and frames kept along the way.";

export const metadata: Metadata = {
  title: "Gallery",
  description,
  alternates: { canonical: "/gallery" },
  openGraph: {
    ...siteOpenGraph,
    title: "Gallery · Rajkumar Neupane",
    description,
    url: "/gallery",
  },
  twitter: {
    ...siteTwitter,
    title: "Gallery · Rajkumar Neupane",
    description,
  },
};

export default async function GalleryPage() {
  const catalog = await loadGalleryCatalog();
  const collectionCount = Math.max(
    1,
    catalog.categories.filter((c) => c.id !== "all").length,
  );

  return (
    <div className="flex flex-1 flex-col">
      <SignalRail>
        <main className="w-full flex-1 px-4 pt-8 pb-16 sm:px-7 sm:pt-11">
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

            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {catalog.photos.length}{" "}
              {catalog.photos.length === 1 ? "frame" : "frames"}
              {catalog.categories.length > 1
                ? ` · ${collectionCount} series`
                : ""}
            </p>
          </header>

          <SignalDivider className="mt-6 mb-5" />

          <PhotographerGallery
            photos={catalog.photos}
            categories={catalog.categories}
          />
        </main>

        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}
