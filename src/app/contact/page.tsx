import type { Metadata } from "next";
import SiteFooter from "@/components/site-footer";
import { CobePostcard } from "@/components/postcard/cobe-postcard";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";
import { siteOpenGraph, siteTwitter } from "@/lib/site-metadata";
import { ContactDirectActions } from "./contact-direct-actions";

const subtitle =
  "Just say hi. Please don't forget to give me your email or social handle if you want me to reach back.";

const seoDescription =
  "Reach Rajkumar Neupane in Toronto, Ontario by postcard, email, LinkedIn, or GitHub for networking, NOC, and infrastructure roles.";

export const metadata: Metadata = {
  title: "Contact",
  description: seoDescription,
  alternates: { canonical: "/contact" },
  openGraph: {
    ...siteOpenGraph,
    title: "Contact · Rajkumar Neupane",
    description: seoDescription,
    url: "/contact",
  },
  twitter: {
    ...siteTwitter,
    title: "Contact · Rajkumar Neupane",
    description: seoDescription,
  },
};

export default function ContactPage() {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <SignalRail>
        <main className="w-full flex-1 px-4 pt-8 pb-14 sm:px-7 sm:pt-11">
          <header className="pb-6">
            <h1 className="heading-serif text-3xl text-foreground">Contact</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {subtitle}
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
