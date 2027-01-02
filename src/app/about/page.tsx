import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { story, workshopPhotos } from "@/data/profile";
import SiteFooter from "@/components/site-footer";
import { PublishBottomNav } from "@/components/bottom-nav/context";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";
import { WEBSITE_ID, jsonLd, personNode } from "@/lib/person-schema";
import { siteOpenGraph, siteTwitter } from "@/lib/site-metadata";
import { siteUrl } from "@/lib/shared";

const description =
  "From chip-level motherboard repair in Kathmandu to passing the Cisco CCNA 200-301 and running a Proxmox and MikroTik home lab in Toronto.";

export const metadata: Metadata = {
  title: "About Rajkumar Neupane",
  description,
  alternates: { canonical: "/about" },
  openGraph: {
    ...siteOpenGraph,
    title: "About Rajkumar Neupane",
    description,
    url: "/about",
  },
  twitter: {
    ...siteTwitter,
    title: "About Rajkumar Neupane",
    description,
  },
};

const profileJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": new URL("/about#profile", siteUrl).toString(),
  url: new URL("/about", siteUrl).toString(),
  name: "My Story · Rajkumar Neupane",
  description,
  isPartOf: { "@id": WEBSITE_ID },
  mainEntity: personNode,
};

const CHAPTER_LINKS: Record<string, { label: string; href: string }[]> = {
  foundation: [
    { label: "Fixing dead motherboards in Kathmandu →", href: "/blog/computer-repairing-in-nepal" },
  ],
  now: [
    { label: "Passing the CCNA →", href: "/blog/ccna-journey" },
    { label: "My homelab →", href: "/docs/labs/my-homelab" },
    { label: "tunit QC tool →", href: "/docs/projects/tunit" },
    { label: "Learning roadmap →", href: "/roadmap" },
  ],
  "off-the-clock": [
    { label: "Photography gallery →", href: "/gallery" },
  ],
};

export default function StoryPage() {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(profileJsonLd) }}
      />
      <PublishBottomNav
        sections={{
          label: "Chapters",
          spy: true,
          items: story.map((c) => ({ label: c.title, href: `/about#${c.id}` })),
        }}
        back={{ label: "Front page", href: "/" }}
      />

      <SignalRail>
        <main className="w-full flex-1 px-4 pt-8 pb-12 sm:px-7 sm:pt-11">
          <header className="space-y-3 pb-6">
            <Link
              href="/#about"
              className="font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              ← back to front page
            </Link>

            <div>
              <h1 className="heading-serif text-3xl text-balance text-foreground">
                My Story
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {description}
              </p>
            </div>
          </header>

          {story.map((chapter) => (
            <article key={chapter.id} id={chapter.id} className="pt-2 pb-6">
              <SignalDivider />
              <h2 className="heading-serif text-2xl text-foreground">
                {chapter.title}
              </h2>

              <div className="mt-3 space-y-3">
                {chapter.paragraphs.map((para, pi) => (
                  <p
                    key={pi}
                    className="max-w-[65ch] text-pretty text-[15px] leading-[1.72] text-foreground/92"
                  >
                    {para}
                  </p>
                ))}
              </div>

              {chapter.id === "off-the-clock" && (
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {workshopPhotos.map((photo) => (
                    <figure key={photo.src}>
                      <div className="overflow-hidden rounded-lg outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
                        <Image
                          src={photo.src}
                          alt={photo.alt}
                          width={400}
                          height={300}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                      {photo.caption ? (
                        <figcaption className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                          {photo.caption}
                        </figcaption>
                      ) : null}
                    </figure>
                  ))}
                </div>
              )}

              {CHAPTER_LINKS[chapter.id] ? (
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-xs">
                  {CHAPTER_LINKS[chapter.id].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </main>

        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}
