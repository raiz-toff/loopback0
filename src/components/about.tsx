import Link from "next/link";
import { identity } from "@/data/profile";
import { Greeting } from "./greeting";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "./panel";
import { SolderingIronText } from "./soldering-iron-text";

export default function About({ className }: { className?: string } = {}) {
  return (
    <Panel id="about" className={className}>
      <PanelHeader>
        <PanelTitle>
          <Greeting />
        </PanelTitle>
      </PanelHeader>
      <PanelContent className="space-y-4">
        <div className="space-y-3.5 text-pretty text-base leading-relaxed text-foreground/90">
          <p className="relative pl-4 sm:pl-5 before:absolute before:left-0.5 before:top-[0.65em] before:size-1.5 before:rounded-full before:bg-muted-foreground/60 before:content-['']">
            I’m Rajkumar Neupane, a CCNA- and CCST-certified networking graduate in Toronto, looking for a network support or NOC role.
          </p>
          <p className="relative pl-4 sm:pl-5 before:absolute before:left-0.5 before:top-[0.65em] before:size-1.5 before:rounded-full before:bg-muted-foreground/60 before:content-['']">
            I test and diagnose hardware at Geek Squad City. After work I build and break routing topologies on a MikroTik and Cisco Catalyst home lab with Proxmox, EVE-NG and Cisco CML.
          </p>
          <p className="relative pl-4 sm:pl-5 before:absolute before:left-0.5 before:top-[0.65em] before:size-1.5 before:rounded-full before:bg-muted-foreground/60 before:content-['']">
            I passed the CCNA on the first attempt after 300+ practice labs in 19 days. The ones I’ve written up are at{" "}
            <Link
              href="/docs/labs"
              className="font-medium underline decoration-border underline-offset-3 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              /docs/labs
            </Link>
            . Before networking, I spent 10 months on chip-level board repair with a <SolderingIronText /> in Kathmandu.
          </p>
        </div>

        <div className="pt-1">
          <Link
            href="/about"
            className="link-underline inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Read my story
            <span aria-hidden>→</span>
          </Link>
        </div>
      </PanelContent>
    </Panel>
  );
}
