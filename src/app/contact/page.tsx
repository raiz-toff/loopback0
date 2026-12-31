import type { Metadata } from "next";
import SiteFooter from "@/components/site-footer";
import { PublishBottomNav } from "@/components/bottom-nav/context";
import { CobePostcard } from "@/components/postcard/cobe-postcard";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";
import { siteOpenGraph } from "@/lib/site-metadata";
import { ContactDirectActions } from "./contact-direct-actions";

const description =
  "Just say hi. Please don't forget to give me your email or social handle if you want me to reach back.";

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
