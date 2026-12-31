import Link from "next/link";
import { Greeting } from "./greeting";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "./panel";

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
          <p>
            I&apos;m Raj. In this fast-moving IT world, I love the infrastructure—the bone of the internet. At the end of the
            day, all the dots are connected by it. I finished CSTN at Canadore College (started at CCST, picked up CCNA along the
            way) and completed a quality control role at Best Buy&apos;s repair depot.
          </p>
          <p>
            Right now, like a lot of builders, I build tools. I hated having to move things around just to add a little note or
            an IP address for a device—especially when I had a college presentation the next day and almost no time for it. I
            also wanted to share blogs and labs on my site, and dumping screenshots wasn&apos;t really an efficient way to
            connect with someone who actually cares about the writing and curation. That&apos;s what led me to create{" "}
            <a
              href="https://marrowdiagram.vercel.app"
              target="_blank"
              rel="noopener"
              className="font-medium underline decoration-border underline-offset-3 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              Marrow
            </a>
            . Although I used AI to build it, I&apos;m curating it daily.
          </p>
          <p>
            While working part-time as a delivery driver with DoorDash, I also made{" "}
            <Link
              href="/docs/projects/milewage"
              className="font-medium underline decoration-border underline-offset-3 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              MileWage
            </Link>
            .
          </p>
          <p>
            Apart from that, I love to curate things. As a beginner on the web and at building things, I sometimes get stuck in
            the loop thinking there might be a better way—but I keep going back to a line from Sheryl Sandberg: &quot;Done is
            better than perfect.&quot;
          </p>
          <p>
            And yes, I&apos;m looking for a job. Ideally a mess that needs sorting, not a place that gatekeeps a free thinker. If
            you find me valuable, hire me :)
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
