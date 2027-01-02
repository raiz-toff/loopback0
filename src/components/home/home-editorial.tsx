"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, FileDown } from "lucide-react";
import SiteFooter from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignalDivider, SignalRail } from "@/components/ui/signal-rail";
import { identity, links } from "@/data/profile";
import { cn } from "@/lib/cn";
import { getContactEmail } from "@/lib/contact";
import { haptic } from "@/lib/haptic";
import { downloadResume } from "@/lib/resume-download";
import {
  playClickSound,
  playCopySuccessSound,
} from "@/lib/soundcn/sound-engine";
import {
  LinkPreview,
  MINIMAL_PEEK_SURFACE,
  MinimalPeekCard,
} from "./preview-primitives";

export type HomePostItem = {
  url: string;
  title: string;
  description?: string;
  dateLabel?: string;
  minutes?: number;
  cover?: string;
  coverDark?: string;
  tags: string[];
};

export type HomeProjectItem = {
  name: string;
  kind: string;
  stack: string;
  href: string;
  source?: string;
  line: string;
  description: string;
  cover?: string;
  coverDark?: string;
  icon?: string;
};

export type HomeLabItem = {
  title: string;
  line: string;
  href: string;
  date: string;
  image?: string;
};

export type HomeEditorialProps = {
  guides: number;
  projects: HomeProjectItem[];
  labs: HomeLabItem[];
  posts: HomePostItem[];
};

type BioCardId =
  | "lab"
  | "bestbuy"
  | "canadore"
  | "marrow"
  | "milewage"
  | "hire";

type BioTriggerIcon = {
  src: string;
  unoptimized?: boolean;
  className?: string;
};

function BioTrigger({
  id,
  activeId,
  panelId,
  icon,
  onToggle,
  children,
}: {
  id: BioCardId;
  activeId: BioCardId | null;
  panelId: string;
  icon?: BioTriggerIcon;
  onToggle: (id: BioCardId) => void;
  children: ReactNode;
}) {
  const isOpen = activeId === id;
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={panelId}
      onClick={(e) => {
        onToggle(id);
        if (e.detail > 0) e.currentTarget.blur();
      }}
      className="group/trig inline cursor-pointer rounded-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {icon ? (
        <Image
          src={icon.src}
          alt=""
          width={16}
          height={16}
          unoptimized={icon.unoptimized}
          className={cn(
            "mr-1 inline-block size-[15px] align-[-2.5px]",
            icon.className
          )}
        />
      ) : null}
      <span
        className={cn(
          "underline decoration-1 underline-offset-[5px] transition-colors",
          isOpen
            ? "decoration-foreground decoration-solid"
            : "decoration-muted-foreground/75 decoration-dotted group-hover/trig:decoration-foreground group-hover/trig:decoration-solid"
        )}
      >
        {children}
      </span>
    </button>
  );
}

function CardArrowLink({
  href,
  external = false,
  primary = false,
  children,
}: {
  href: string;
  external?: boolean;
  primary?: boolean;
  children: ReactNode;
}) {
  const cls = cn(
    "relative inline-flex h-6 items-center gap-1 rounded-sm px-1.5 font-mono text-[11px] underline decoration-border underline-offset-3 transition-[background-color,color,text-decoration-color,transform] duration-150 hover:bg-muted hover:decoration-foreground active:bg-muted active:scale-[0.96] after:absolute after:-inset-y-2 after:inset-x-0",
    primary ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cls}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

function InlineBioSlot({
  id,
  open,
  children,
}: {
  id: string;
  open: boolean;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      inert={!open ? true : undefined}
      className={cn(
        "grid transition-[grid-template-rows,opacity,margin] duration-220 ease-[cubic-bezier(0.2,0,0,1)]",
        open
          ? "mt-3 mb-1 grid-rows-[1fr] opacity-100"
          : "mt-0 mb-0 grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="min-h-0 overflow-hidden p-px">{children}</div>
    </div>
  );
}

function InlineHireCard({ active }: { active: boolean }) {
  const [email, setEmail] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle"
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!active || status === "ready" || status === "loading") return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setStatus("loading");
      getContactEmail()
        .then((addr) => {
          if (cancelled) return;
          setEmail(addr);
          setStatus("ready");
        })
        .catch(() => {
          if (cancelled) return;
          setStatus("error");
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [active, status]);

  const handleCopy = async () => {
    if (!email) return;
    try {
      void playCopySuccessSound();
      haptic();
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // address remains selectable
    }
  };

  return (
    <Card size="sm">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="size-1.5 rounded-full bg-foreground"
            aria-hidden
          />
          <CardTitle>Toronto &amp; GTA</CardTitle>
          <span className="text-xs text-muted-foreground">
            · open to infrastructure, NOC, or networking roles
          </span>
        </div>
        <CardAction>
          <CardArrowLink href="/contact">/contact →</CardArrowLink>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="flex flex-wrap items-center gap-1.5">
          {status === "ready" && email ? (
            <div className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 pr-1 pl-2.5">
              <a
                href={`mailto:${email}`}
                className="font-mono text-xs text-foreground underline decoration-border underline-offset-3 select-all hover:decoration-foreground"
              >
                {email}
              </a>
              <Button
                variant="outline"
                size="xs"
                onClick={handleCopy}
                aria-label={copied ? "Copied email" : "Copy email"}
              >
                {copied ? (
                  <>
                    <Check className="size-2.5 text-foreground" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-2.5" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>
          ) : status === "error" ? (
            <a
              href={links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              Message on LinkedIn ↗
            </a>
          ) : (
            <Badge variant="secondary" className="h-7 px-2.5">
              Loading email…
            </Badge>
          )}

          <Button
            variant="default"
            onClick={() => {
              downloadResume().catch(() => {});
            }}
          >
            <FileDown />
            <span>Resume (PDF)</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function EditorialSection({
  id,
  title,
  more,
  children,
}: {
  id: string;
  title: string;
  more?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section id={id} className="relative mt-8">
      <SignalDivider />
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="heading-serif text-xl text-foreground">{title}</h2>
        {more ? (
          <Link
            href={more.href}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "relative after:absolute after:-inset-y-2 after:inset-x-0"
            )}
          >
            <span>{more.label}</span>
            <ArrowUpRight className="size-3" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function HomeEditorial({
  guides,
  projects,
  labs,
  posts,
}: HomeEditorialProps) {
  const [activeCard, setActiveCard] = useState<BioCardId | null>(null);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [lastPastCard, setLastPastCard] = useState<"bestbuy" | "canadore">(
    "bestbuy"
  );
  const [lastToolCard, setLastToolCard] = useState<"marrow" | "milewage">(
    "marrow"
  );

  const toggleCard = (id: BioCardId) => {
    void playClickSound({ volume: 0.45 });
    haptic(25);
    if (id === "bestbuy" || id === "canadore") setLastPastCard(id);
    if (id === "marrow" || id === "milewage") setLastToolCard(id);
    setActiveCard((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    if (!activeCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveCard(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCard]);

  const pastOpen = activeCard === "bestbuy" || activeCard === "canadore";
  const shownPast =
    activeCard === "bestbuy" || activeCard === "canadore"
      ? activeCard
      : lastPastCard;

  const toolOpen = activeCard === "marrow" || activeCard === "milewage";
  const shownTool =
    activeCard === "marrow" || activeCard === "milewage"
      ? activeCard
      : lastToolCard;

  return (
    <SignalRail>
      <main className="w-full flex-1 px-4 pt-8 pb-12 sm:px-7 sm:pt-11">
        {/* ── Identity Header: 7.2px Rounded-Square Portrait + Geist Serif H1 + Resume CTA ── */}
        <section id="about" className="relative">
          <div className="flex items-center justify-between gap-3.5">
            <div className="flex min-w-0 items-center gap-3.5">
              <Image
                src="/img/portrait.jpg"
                alt={identity.name}
                width={56}
                height={56}
                priority
                className="size-12 shrink-0 rounded-lg object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
              />
              <div className="min-w-0">
                <h1 className="heading-serif text-2xl leading-none text-foreground">
                  {identity.name}
                </h1>
                <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                  <a
                    href={identity.locationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${identity.location}, open in Google Maps`}
                    className="underline-offset-3 hover:text-foreground hover:underline"
                  >
                    {identity.location}
                  </a>
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={resumeBusy}
              onClick={() => {
                if (resumeBusy) return;
                void playClickSound({ volume: 0.45 });
                haptic(25);
                setResumeBusy(true);
                downloadResume()
                  .catch(() => {})
                  .finally(() => setResumeBusy(false));
              }}
              className="shrink-0"
            >
              <FileDown />
              <span>{resumeBusy ? "Preparing…" : "Resume"}</span>
            </Button>
          </div>

          {/* ── Present-first Paratactic Bio ── */}
          <div className="mt-5 space-y-3.5 text-[15px] leading-[1.7] text-pretty text-foreground/95">
            <p>
              I&apos;m Raj. I like to fix broken, messy things (sometimes I
              break them to fix them, I guess that&apos;s how we learn). Like
              every homelabber, I&apos;m a DIY person and I like to fix it
              myself before I ask anyone.
            </p>

            {/* 2. Present lab -> inline Mira Card */}
            <div>
              <p>
                I&apos;m practicing and learning in a meaningful{" "}
                <BioTrigger
                  id="lab"
                  activeId={activeCard}
                  panelId="bio-slot-lab"
                  icon={{
                    src: "/favicon.svg",
                    unoptimized: true,
                    className: "rounded-[3.5px] object-contain",
                  }}
                  onToggle={toggleCard}
                >
                  lab
                </BioTrigger>{" "}
                on used hardware from eBay.
              </p>

              <InlineBioSlot id="bio-slot-lab" open={activeCard === "lab"}>
                <Card size="sm">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Image
                        src="/favicon.svg"
                        alt=""
                        width={15}
                        height={15}
                        unoptimized
                        className="size-3.5 shrink-0 rounded-[2px] object-contain"
                      />
                      <CardTitle>
                        <Link
                          href="/docs/labs/my-homelab"
                          className="underline-offset-3 hover:underline"
                        >
                          Home Lab
                        </Link>
                      </CardTitle>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Toronto · 2024 – present
                      </span>
                    </div>
                    <CardAction>
                      <CardArrowLink href="/docs/labs/my-homelab" primary>
                        overview →
                      </CardArrowLink>
                    </CardAction>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <p className="text-[13px] leading-relaxed text-foreground/90">
                      Runs EVE-NG, Cisco CML, local GitLab for lab configs, and
                      Prometheus with Grafana (a total rabbit hole, although
                      I&apos;ve learned to control myself from overspending).
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="font-mono">
                        MikroTik hAP ax2 (NAT/FW)
                      </Badge>
                      <span className="text-xs text-muted-foreground">→</span>
                      <Badge variant="outline" className="font-mono">
                        Catalyst 3560-CX (VLANs)
                      </Badge>
                      <span className="text-xs text-muted-foreground">→</span>
                      <Badge variant="outline" className="font-mono">
                        Proxmox VE (gaming PC)
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </InlineBioSlot>
            </div>

            {/* 3. Past inventory */}
            <div>
              <p>
                I worked at{" "}
                <BioTrigger
                  id="bestbuy"
                  activeId={activeCard}
                  panelId="bio-slot-past"
                  icon={{
                    src: "/img/best-buy-logo.png",
                    className:
                      "rounded-[3.5px] object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10",
                  }}
                  onToggle={toggleCard}
                >
                  Best Buy Geek Squad City
                </BioTrigger>
                , moved to Toronto for{" "}
                <BioTrigger
                  id="canadore"
                  activeId={activeCard}
                  panelId="bio-slot-past"
                  icon={{
                    src: "/img/canadore-college-logo.png",
                    className:
                      "rounded-[3.5px] bg-white p-[1px] object-contain outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10",
                  }}
                  onToggle={toggleCard}
                >
                  CSTN at Canadore College
                </BioTrigger>{" "}
                (got{" "}
                <a
                  href="https://www.credly.com/badges/35041e90-14b2-41e3-8d26-e31f2317213f/public_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-3"
                >
                  CCST
                </a>{" "}
                first, then{" "}
                <a
                  href="https://www.credly.com/badges/af584e8e-7709-4027-9042-183d9a6a4c23/public_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-3"
                >
                  CCNA
                </a>{" "}
                after college), worked a stretch in logistics at Nepamed
                Healthcare, and spent time on board repair in{" "}
                <a
                  href="https://www.kantipurtechnical.com/training/chip-level-laptop-repairing-training/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-3"
                >
                  Kathmandu
                </a>
                .
              </p>

              <InlineBioSlot id="bio-slot-past" open={pastOpen}>
                <Card size="sm" className={shownPast === "bestbuy" ? undefined : "hidden"}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Image
                        src="/img/best-buy-logo.png"
                        alt=""
                        width={16}
                        height={16}
                        className="size-4 shrink-0 rounded-sm object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                      />
                      <CardTitle>Best Buy Geek Squad City</CardTitle>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Quality Control &amp; Diagnostics · Aug - Dec 2026
                      </span>
                    </div>
                    <CardAction>
                      <Badge variant="secondary" className="font-mono">
                        Brampton, ON
                      </Badge>
                    </CardAction>
                  </CardHeader>
                  <CardContent>
                    <p className="text-[13px] leading-relaxed text-foreground/90">
                      Ran final hardware and OS diagnostics across Windows,
                      macOS, Android, and iOS on repaired computers, phones,
                      tablets, and network devices before recertification.
                      Handled PIPEDA-compliant factory resets, component
                      replacements, and root-cause failure codes.
                    </p>
                  </CardContent>
                </Card>

                <Card size="sm" className={shownPast === "canadore" ? undefined : "hidden"}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Image
                        src="/img/canadore-college-logo.png"
                        alt=""
                        width={16}
                        height={16}
                        className="size-4 shrink-0 rounded-sm bg-white p-[1px] object-contain outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                      />
                      <CardTitle>Canadore College</CardTitle>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        CSTN Networking Diploma · 2023 - 2025
                      </span>
                    </div>
                    <CardAction>
                      <Badge variant="secondary" className="font-mono">
                        Toronto, ON
                      </Badge>
                    </CardAction>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-[13px] leading-relaxed text-foreground/90">
                      Routing and switching from Packet Tracer to physical
                      Cisco racks, plus Windows Server, Active Directory, and
                      Linux. Volunteered as a peer mentor walking classmates
                      through VLANs, OSPF, STP, and ACLs on the lab racks.
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href="https://www.credly.com/badges/35041e90-14b2-41e3-8d26-e31f2317213f/public_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative inline-flex min-h-7 items-center transition-transform duration-150 active:scale-[0.96] after:absolute after:-inset-y-1.5 after:inset-x-0"
                      >
                        <Badge variant="outline" className="font-mono hover:bg-muted">
                          CCST Networking (Lifetime) ↗
                        </Badge>
                      </a>
                      <a
                        href="https://www.credly.com/badges/af584e8e-7709-4027-9042-183d9a6a4c23/public_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative inline-flex min-h-7 items-center transition-transform duration-150 active:scale-[0.96] after:absolute after:-inset-y-1.5 after:inset-x-0"
                      >
                        <Badge variant="outline" className="font-mono hover:bg-muted">
                          CCNA (200-301) ↗
                        </Badge>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </InlineBioSlot>
            </div>

            {/* 4. Side tools */}
            <div>
              <p>
                I use AI daily to analyze, fix, and build tools (mostly pulling
                what I need from a model that yaps too much), including{" "}
                <BioTrigger
                  id="marrow"
                  activeId={activeCard}
                  panelId="bio-slot-tools"
                  icon={{
                    src: "/img/marrow/icon.svg",
                    unoptimized: true,
                    className: "rounded-[3.5px] object-contain",
                  }}
                  onToggle={toggleCard}
                >
                  Marrow
                </BioTrigger>
                , an interactive topology for notes and IPs that shouldn&apos;t
                be screenshots, and{" "}
                <BioTrigger
                  id="milewage"
                  activeId={activeCard}
                  panelId="bio-slot-tools"
                  icon={{
                    src: "/img/milewage/app-icon.svg",
                    unoptimized: true,
                    className:
                      "rounded-[3.5px] object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10",
                  }}
                  onToggle={toggleCard}
                >
                  MileWage
                </BioTrigger>{" "}
                from DoorDash.
              </p>

              <InlineBioSlot id="bio-slot-tools" open={toolOpen}>
                <Card size="sm" className={shownTool === "marrow" ? undefined : "hidden"}>
                  <CardHeader className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Image
                        src="/img/marrow/icon.svg"
                        alt=""
                        width={15}
                        height={15}
                        unoptimized
                        className="size-3.5 shrink-0 rounded-[2px] object-contain"
                      />
                      <CardTitle>
                        <Link
                          href="/docs/projects/marrow"
                          className="underline-offset-3 hover:underline"
                        >
                          Marrow
                        </Link>
                      </CardTitle>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        TypeScript · ELKjs · Vite
                      </span>
                    </div>
                    <div className="-mr-1.5 flex flex-wrap items-center gap-0.5">
                      <CardArrowLink href="/docs/projects/marrow" primary>
                        overview →
                      </CardArrowLink>
                      <CardArrowLink href="https://marrowdiagram.vercel.app" external>
                        live ↗
                      </CardArrowLink>
                      <CardArrowLink href="https://github.com/raiz-toff/Marrow" external>
                        source ↗
                      </CardArrowLink>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-[13px] leading-relaxed text-foreground/90">
                      Compiles YAML network descriptions into self-contained,
                      interactive HTML diagrams and SVG components so device
                      notes, interfaces, and IPs stay live instead of locked
                      in static screenshots.
                    </p>
                  </CardContent>
                </Card>

                <Card size="sm" className={shownTool === "milewage" ? undefined : "hidden"}>
                  <CardHeader className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Image
                        src="/img/milewage/app-icon.svg"
                        alt=""
                        width={15}
                        height={15}
                        unoptimized
                        className="size-3.5 shrink-0 rounded-[2px] object-contain"
                      />
                      <CardTitle>
                        <Link
                          href="/docs/projects/milewage"
                          className="underline-offset-3 hover:underline"
                        >
                          MileWage
                        </Link>
                      </CardTitle>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Kotlin · Docker · Tailscale
                      </span>
                    </div>
                    <div className="-mr-1.5 flex flex-wrap items-center gap-0.5">
                      <CardArrowLink href="/docs/projects/milewage" primary>
                        overview →
                      </CardArrowLink>
                      <CardArrowLink href="https://github.com/raiz-toff/Milewage" external>
                        source ↗
                      </CardArrowLink>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-[13px] leading-relaxed text-foreground/90">
                      Self-hosted shift and mileage tracker built while
                      driving for DoorDash in the GTA. A native Android app
                      records the shift; a server you own (reached over
                      Tailscale) keeps the miles and earnings. Successor to
                      Comma.
                    </p>
                  </CardContent>
                </Card>
              </InlineBioSlot>
            </div>

            {/* 5. Flat close */}
            <div>
              <p>
                Looking for{" "}
                <BioTrigger
                  id="hire"
                  activeId={activeCard}
                  panelId="bio-slot-hire"
                  onToggle={toggleCard}
                >
                  infrastructure or networking work
                </BioTrigger>
                .
              </p>

              <InlineBioSlot id="bio-slot-hire" open={activeCard === "hire"}>
                <InlineHireCard active={activeCard === "hire"} />
              </InlineBioSlot>
            </div>
          </div>

          {/* Quiet Plain Text Links */}
          <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-muted-foreground">
            <a
              href={links.github}
              target="_blank"
              rel="noopener"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
            <span aria-hidden className="select-none opacity-45">
              ·
            </span>
            <a
              href={links.linkedin}
              target="_blank"
              rel="noopener"
              className="transition-colors hover:text-foreground"
            >
              LinkedIn
            </a>
            <span aria-hidden className="select-none opacity-45">
              ·
            </span>
            <a
              href={links.credly}
              target="_blank"
              rel="noopener"
              className="transition-colors hover:text-foreground"
            >
              Credly
            </a>
            <span aria-hidden className="select-none opacity-45">
              ·
            </span>
            <Link
              href="/about"
              className="transition-colors hover:text-foreground"
            >
              My story
            </Link>
            <span aria-hidden className="select-none opacity-45">
              ·
            </span>
            <Link
              href="/roadmap"
              className="transition-colors hover:text-foreground"
            >
              Roadmap
            </Link>
          </div>
        </section>

        {/* ── Projects Section ── */}
        <EditorialSection
          id="projects"
          title="Projects"
          more={{ href: links.projects, label: "All projects" }}
        >
          <ul className="-mx-2 divide-y divide-border/65">
            {projects.map((p) => {
              const external = p.href.startsWith("http");
              const rowClass =
                "group flex items-baseline justify-between gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted";
              const rowInner = (
                <>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
                      {p.name}
                    </span>
                    <span className="zen-desc text-[13px] text-muted-foreground">
                      {" "}
                      · {p.line}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {p.kind}
                    {external ? (
                      <span
                        aria-hidden
                        className="ml-1 inline-block transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      >
                        ↗
                      </span>
                    ) : null}
                  </span>
                </>
              );

              return (
                <li key={p.name}>
                  {p.cover ? (
                    <LinkPreview
                      href={p.href}
                      external={external}
                      className={rowClass}
                      popupClassName={MINIMAL_PEEK_SURFACE}
                      popup={
                        <MinimalPeekCard
                          cover={p.cover}
                          coverDark={p.coverDark}
                          caption={p.stack}
                        />
                      }
                    >
                      {rowInner}
                    </LinkPreview>
                  ) : (
                    <Link
                      href={p.href}
                      {...(external
                        ? { target: "_blank", rel: "noopener" }
                        : {})}
                      className={rowClass}
                    >
                      {rowInner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </EditorialSection>

        {/* ── Lab Notes Section ── */}
        <EditorialSection
          id="lab-log"
          title="Lab notes"
          more={{ href: links.labs, label: `All ${guides} notes` }}
        >
          <ul className="-mx-2 divide-y divide-border/65">
            {labs.slice(0, 4).map((l) => {
              const rowClass =
                "group flex items-baseline justify-between gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted";
              const rowInner = (
                <>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
                      {l.title}
                    </span>
                    <span className="zen-desc text-[13px] text-muted-foreground">
                      {" "}
                      · {l.line}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                    {l.date}
                  </span>
                </>
              );

              return (
                <li key={l.href}>
                  {l.image ? (
                    <LinkPreview
                      href={l.href}
                      className={rowClass}
                      popupClassName={MINIMAL_PEEK_SURFACE}
                      popup={<MinimalPeekCard cover={l.image} />}
                    >
                      {rowInner}
                    </LinkPreview>
                  ) : (
                    <Link href={l.href} className={rowClass}>
                      {rowInner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </EditorialSection>

        {/* ── Writing Section ── */}
        <EditorialSection
          id="blog"
          title="Writing"
          more={{ href: links.blog, label: "All posts" }}
        >
          <ul className="-mx-2 divide-y divide-border/65">
            {posts.slice(0, 4).map((p) => {
              const rowClass =
                "group flex items-baseline justify-between gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted";
              const rowInner = (
                <>
                  <span className="min-w-0 flex-1 text-sm font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
                    {p.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                    {[p.minutes ? `${p.minutes}m` : undefined, p.dateLabel]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </>
              );

              return (
                <li key={p.url}>
                  {p.cover || p.description ? (
                    <LinkPreview
                      href={p.url}
                      className={rowClass}
                      popupClassName={MINIMAL_PEEK_SURFACE}
                      popup={
                        <MinimalPeekCard
                          cover={p.cover}
                          coverDark={p.coverDark}
                          note={p.description}
                        />
                      }
                    >
                      {rowInner}
                    </LinkPreview>
                  ) : (
                    <Link href={p.url} className={rowClass}>
                      {rowInner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </EditorialSection>
      </main>

      <SiteFooter embedded />
    </SignalRail>
  );
}
