import About from "@/components/about";
import Certifications from "@/components/certifications";
import Experiences from "@/components/experiences";
import FeaturedPosts from "@/components/featured-posts";
import LabLog from "@/components/lab-log";
import Overview from "@/components/overview";
import { Separator } from "@/components/panel";
import ProfileHeader from "@/components/profile-header";
import Projects from "@/components/projects";
import RoadmapPanel from "@/components/roadmap-panel";
import SectionNav from "@/components/section-nav";
import SiteFooter from "@/components/site-footer";
import SocialLinks from "@/components/social-links";
import TechStack from "@/components/tech-stack";
import { PublishBottomNav } from "@/components/bottom-nav/context";
import { HOME_SECTIONS } from "@/components/bottom-nav/home-sections";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { siteOpenGraph } from "@/lib/site-metadata";
import { ConductorStripe } from "@/components/conductor-stripe";


// The full home view. `/` serves it in place of the zen view when the
// `home-view` cookie says "full" (see src/proxy.ts); /full itself stays out of
// search and points search engines at "/".
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...siteOpenGraph, url: "/" },
  robots: { index: false, follow: true },
};

export default function FullHome() {
  return (
    <ViewTransition name="home-view" share="home-swap" default="none">
    {/* Shared with the other home view (same name), so switching zen/full cross-fades the page
        instead of cutting; it never pairs on other navigations. CSS: globals.css, Step 6b. */}
    <div id="top" className="relative isolate flex-1">
      <SectionNav />
      <PublishBottomNav sections={{ label: "Sections", spy: true, items: HOME_SECTIONS }} />
      <main className="max-w-screen overflow-x-clip px-2">
        <article className="mx-auto md:max-w-3xl">
          <ProfileHeader />
          <Separator />

          <SocialLinks />
          <Overview />
          <Separator />

          <About />
          <Separator />


          <TechStack />
          <Separator />

          <Experiences />
          <Separator />

          <Certifications />
          <Separator />

          {/* Renders (with its own trailing divider) only when posts are featured */}
          <FeaturedPosts />

          <LabLog />
          <Separator />

          <Projects />
          <Separator />

          <aside aria-label="Learning roadmap" className="contents">
            <RoadmapPanel />
          </aside>
        </article>
      </main>
      {/* Brand signature: the T568B conductor stripe above the footer.
          Homepage-only for now; moves into SiteFooter to show site-wide. */}
      <div className="max-w-screen overflow-x-clip px-2">
        <div className="mx-auto border-x border-line md:max-w-3xl">
          <ConductorStripe />
        </div>
      </div>
      <SiteFooter />
    </div>
    </ViewTransition>
  );
}
