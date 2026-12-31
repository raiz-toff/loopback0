import type { Metadata } from "next";
import { ViewTransition } from "react";
import { PublishBottomNav } from "@/components/bottom-nav/context";
import { ZEN_SECTIONS } from "@/components/bottom-nav/home-sections";
import {
  HomeEditorial,
  type HomeLabItem,
  type HomePostItem,
  type HomeProjectItem,
} from "@/components/home/home-editorial";
import { labLog, projects } from "@/data/profile";
import { getPostsWithMinutes } from "@/lib/blog-posts";
import { jsonLd, personNode, websiteNode } from "@/lib/person-schema";
import { siteOpenGraph } from "@/lib/site-metadata";
import { isOverviewPage, source } from "@/lib/source";

// Person + WebSite for the front page, from the shared entity in
// lib/person-schema.ts (no jobTitle there, on purpose: see that file).
const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [personNode, websiteNode],
};

// The home page's own canonical and og:url. A page's openGraph replaces the
// layout's, so it spreads the shared defaults and adds the url.
export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
  openGraph: { ...siteOpenGraph, url: "/" },
};

const PROJECT_FACTS: Record<string, string> = {
  Marrow:
    "Turns a YAML description of a network into an interactive diagram in one self-contained HTML file.",
  MileWage:
    "Mileage tracker for delivery drivers: an Android app records the shift, a server you own keeps the data.",
  tunit:
    "One Go binary for hardware checks, CPU stress, network checks and HTTP load tests, on a repair bench or in CI.",
};

const PROJECT_MEDIA: Record<
  string,
  { cover?: string; coverDark?: string; icon?: string }
> = {
  Marrow: {
    cover: "/blog/covers/marrow-bottle.png",
    icon: "/img/marrow/icon.svg",
  },
  MileWage: {
    cover: "/blog/covers/milewage.png",
    icon: "/img/milewage/app-icon.svg",
  },
  tunit: {
    cover: "/blog/covers/tunit-plotter.png",
    coverDark: "/blog/covers/tunit-plotter-dark.png",
  },
};

/** Written lab guides: every published page under the two lab sections, minus the overview pages. */
function labGuideCount() {
  return source
    .getPages()
    .filter(
      (p) =>
        /^\/docs\/(labs|ccna-labs)\//.test(p.url) &&
        !isOverviewPage(p)
    ).length;
}

export default async function Home() {
  const guides = labGuideCount();
  const rawPosts = await getPostsWithMinutes();

  const homeProjects: HomeProjectItem[] = projects.map((p) => ({
    name: p.name,
    kind: p.kind,
    stack: p.stack,
    href: p.page ?? p.docs ?? p.source ?? "#",
    source: p.source,
    line: PROJECT_FACTS[p.name] ?? p.description,
    description: p.description,
    ...PROJECT_MEDIA[p.name],
  }));

  const homeLabs: HomeLabItem[] = labLog.map((l) => ({
    title: l.title,
    line: l.blurb,
    href: l.href,
    date: l.date,
    image: l.image,
  }));

  const homePosts: HomePostItem[] = rawPosts.map((p) => ({
    url: p.url,
    title: p.title,
    description: p.description,
    dateLabel: p.date?.toLocaleDateString("en-CA", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }),
    minutes: p.minutes,
    cover: p.image,
    coverDark: p.imageDark,
    tags: p.tags.map((t) => t.name),
  }));

  return (
    <ViewTransition name="home-view" share="home-swap" default="none">
      <div id="top" className="zen-home relative isolate flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(homeJsonLd) }}
        />
        <PublishBottomNav
          sections={{ label: "Sections", spy: true, items: ZEN_SECTIONS }}
        />
        <HomeEditorial
          guides={guides}
          projects={homeProjects}
          labs={homeLabs}
          posts={homePosts}
        />
      </div>
    </ViewTransition>
  );
}
