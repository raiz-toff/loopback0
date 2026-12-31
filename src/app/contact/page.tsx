import type { Metadata } from "next";
import SiteFooter from "@/components/site-footer";
import { PublishBottomNav } from "@/components/bottom-nav/context";
import { CobePostcard } from "@/components/postcard/cobe-postcard";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";
import { siteOpenGraph, siteTwitter } from "@/lib/site-metadata";
import { ContactDirectActions } from "./contact-direct-actions";

const description =
  "Reach Rajkumar Neupane in Toronto, Ontario by postcard, email, LinkedIn, or GitHub for networking, NOC, and infrastructure roles.";

export const metadata: Metadata = {
  title: "Contact",
  description,
  alternates: { canonical: "/contact" },
  openGraph: {
    ...siteOpenGraph,
    title: "Contact · Rajkumar Neupane",
    description,
    url: "/contact",
  },
  twitter: {
    ...siteTwitter,
    title: "Contact · Rajkumar Neupane",
    description,
  },
};

export default function ContactPage() {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <PublishBottomNav back={{ label: "Front page", href: "/" }} />

      <SignalRail>
        <main className="w-full flex-1 px-4 pt-8 pb-14 sm:px-7 sm:pt-11">
          <header className="pb-6">
            <h1 className="heading-serif text-3xl text-foreground">Contact</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {description}
            </p>
          </header>

          <SignalDivider />

          <section aria-label="Say hi" className="py-5 sm:py-7">
            <CobePostcard landStyle="outline" />
            <ContactDirectActions />
          </section>
        </main>

        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}
