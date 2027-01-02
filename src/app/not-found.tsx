import type { Metadata } from "next";
import Link from "next/link";
import { CableTester } from "@/components/cable-tester";
import { Mascot } from "@/components/mascot";
import SiteFooter from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { SignalRail } from "@/components/ui/signal-rail";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <SignalRail>
      <main className="flex w-full flex-1 items-center justify-center px-4 py-16 sm:px-7">
        {/* `group`: hovering the home link plugs the cable into the tester. */}
        <div className="group flex w-full max-w-xl flex-col items-center gap-6 text-center">
          <div className="flex w-full flex-col items-center gap-2 sm:flex-row sm:items-end">
            <Mascot
              directions="/mascot/raj-v2-directions.webp"
              reactions="/mascot/raj-v2-reactions.webp"
              size={120}
              label="cartoon Rajkumar"
              className="sm:-mr-4 sm:mb-2"
            />
            <CableTester />
          </div>
          <div>
            <p className="font-mono text-xs text-muted-foreground">404</p>
            <h1 className="heading-serif mt-2 text-3xl text-foreground">
              This page isn&apos;t connected.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              The link you followed doesn&apos;t lead anywhere on this site.
            </p>
            <Button
              variant="default"
              nativeButton={false}
              render={<Link href="/" />}
              className="mt-4"
            >
              Back to the homepage
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter embedded />
    </SignalRail>
  );
}
