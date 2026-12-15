import type { Metadata } from "next";
import { ViewTransition, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import SiteFooter from "@/components/site-footer";
import { ConductorStripe } from "@/components/conductor-stripe";
import { Panel, PanelHeader, PanelTitle, Separator } from "@/components/panel";
import { ProtectedEmail } from "@/components/protected-contact";
import { VerifiedIcon } from "@/components/icons";
import { PublishBottomNav } from "@/components/bottom-nav/context";
import { ZEN_SECTIONS } from "@/components/bottom-nav/home-sections";
import { certInterfaces, identity, links, projects } from "@/data/profile";
import { getPosts } from "@/lib/blog-posts";
import { source } from "@/lib/source";
import { personNode, websiteNode, jsonLd } from "@/lib/person-schema";
import { siteOpenGraph } from "@/lib/site-metadata";

// The home page, zen view (the default): proof first, one line per item.
// The full view lives in src/app/full and is served at "/" when the visitor
// picks it with the switch (cookie read in src/proxy.ts).
//
// Section ids match the old home anchors (/#about, /#stack, /#lab-log, /#blog,
// ...) so links from the mobile menu and other pages land in either view.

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

/** Written lab guides: every published page under the two lab sections, minus the overview pages. */
function labGuideCount() {
  return source
    .getPages()
    .filter((p) => /^\/docs\/(labs|ccna-labs)\//.test(p.url) && !p.path.endsWith("index.mdx")).length;
}

function Row({ href, title, meta, extra, children }: { href: string; title: string; meta?: string; extra?: boolean; children?: ReactNode }) {
  const external = href.startsWith("http");
  return (
    <li className={`border-b border-line last:border-b-0${extra ? " zen-extra" : ""}`}>
      <Link
        href={href}
        {...(external ? { target: "_blank", rel: "noopener" } : {})}
        className="group flex items-baseline gap-3 px-4 py-2.5 hover:bg-muted/40"
      >
        <span className="min-w-0 flex-1">
          <span className="text-sm font-medium group-hover:underline group-hover:underline-offset-4">{title}</span>
          {children ? <span className="zen-desc text-sm text-muted-foreground"> — {children}</span> : null}
        </span>
        {meta ? <span className="shrink-0 font-mono text-xs text-muted-foreground">{meta}</span> : null}
      </Link>
    </li>
  );
}

function Section({ id, title, more, children }: { id: string; title: string; more?: { href: string; label: string }; children: ReactNode }) {
  return (
    <Panel id={id}>
      <PanelHeader className="flex items-baseline justify-between">
        <PanelTitle className="text-xl">{title}</PanelTitle>
        {more ? (
          <Link href={more.href} className="font-mono text-xs text-muted-foreground hover:text-foreground">
            {more.label} →
          </Link>
        ) : null}
      </PanelHeader>
      {children}
    </Panel>
  );
}

// One line per project, from each project's overview description.
const PROJECT_FACTS: Record<string, string> = {
  Marrow: "Turns a YAML description of a network into an interactive diagram in one self-contained HTML file.",
  MileWage: "Mileage tracker for delivery drivers: an Android app records the shift, a server you own keeps the data.",
  tunit: "One Go binary for hardware checks, CPU stress, network checks and HTTP load tests, on a repair bench or in CI.",
};

// One line per lab, from each guide's description; links match the lab log.
const LABS = [
  { title: "Inter-VLAN routing", line: "Routed between VLANs two ways, a port per VLAN and router-on-a-stick, and verified both with pings.", href: "/docs/labs/vlan-labs/intervlan-routing", date: "Jan 2026" },
  { title: "Access port VLANs", line: "VLANs on a Cisco 2960, with access ports assigned to each.", href: "/docs/labs/vlan-labs/access-vlan", date: "Nov 2025" },
  { title: "CDP and LLDP across vendors", line: "Both discovery protocols side by side, with Cisco-only discovery kept off the third-party links.", href: "/docs/labs/multi-vendor", date: "Jan 2026" },
  { title: "Software deployment with PowerShell", line: "Installs pushed from a domain controller to member PCs with remoting and silent installers.", href: "/docs/labs/windows-powershell/centralized-deployment", date: "Feb 2026" },
  { title: "Office network on one trunk", line: "VLANs, router-on-a-stick, and one Dnsmasq server for DHCP and DNS.", href: "/docs/labs/office-setup", date: "Dec 2025" },
];

// `extra` rows are hidden (globals.css, Step 6a), which keeps the four that matter most (the home
// lab already has its own section; DoorDash stays for the Comma and MileWage story). `detail`
// hides on phones there.
const EXPERIENCE: { role: string; org: string; detail?: string; when: string; extra?: boolean }[] = [
  { role: "Product tester, hardware diagnostics and QA", org: "Geek Squad City (Best Buy), Brampton", when: "2026 — present" },
  { role: "Home lab", org: "self-directed", detail: "the lab above", when: "2024 — present", extra: true },
  { role: "Delivery driver", org: "DoorDash", detail: "8,000+ deliveries while job hunting; built Comma to track shifts and mileage", when: "2025 — 2026" },
  { role: "Peer technical mentor (volunteer)", org: "Canadore College", detail: "walked classmates through VLANs, OSPF, STP and ACLs on the lab racks", when: "2023 — 2025" },
  { role: "Diploma, Computer Systems Technician – Networking", org: "Canadore College", when: "2023 — 2025" },
  { role: "Operations coordinator", org: "Nepamed Healthcare, Kathmandu", when: "2022 — 2023", extra: true },
  { role: "Chip-level repair trainee", org: "Kantipur Technical Institute, Kathmandu", detail: "traced power faults on dead laptop boards", when: "2021 — 2022", extra: true },
];

export default function Home() {
  const guides = labGuideCount();
  // The home lab write-up is a draft for now. A draft has no page, so its link shows only once
  // the page is published (no dead "how it's built" link in the meantime).
  const homelabPage = source.getPage(["labs", "my-homelab"]);
  const posts = getPosts();
  const certs = certInterfaces.filter((c) => c.date);

  const numbers = [
    { value: "300+", label: "practice labs before the CCNA exam" },
    { value: "19 days", label: "of full-time study, then passed on the first try" },
    { value: String(guides), label: "lab guides written up" },
    { value: String(projects.length), label: "open-source tools" },
  ];

  return (
    <ViewTransition name="home-view" share="home-swap" default="none">
    {/* Shared with the other home view (same name), so switching zen/full cross-fades the page
        instead of cutting; it never pairs on other navigations. CSS: globals.css, Step 6b. */}
    <div id="top" className="zen-home relative isolate flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(homeJsonLd) }}
      />
      <PublishBottomNav sections={{ label: "Sections", spy: true, items: ZEN_SECTIONS }} />
      <main className="max-w-screen overflow-x-clip px-2">
        <article className="mx-auto md:max-w-3xl">
          {/* 1. who, what, contact: one screen-height or less */}
          <Panel id="about">
            <div className="flex items-center gap-4 px-4 pt-6">
              <Image
                src="/img/portrait.jpg"
                alt="Rajkumar Neupane"
                width={64}
                height={64}
                className="size-14 rounded-full object-cover ring-1 ring-line"
                priority
              />
              <div className="min-w-0">
                <h1 className="flex items-center gap-1.5 text-xl font-medium tracking-tight">
                  {identity.name}
                  <VerifiedIcon className="size-4 text-led-green/90" aria-hidden />
                </h1>
                <p className="text-sm text-muted-foreground">
                  CCNA · CCST ·{" "}
                  <a
                    href={identity.locationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${identity.location}, open in Google Maps`}
                    className="link hover:text-foreground"
                  >
                    {identity.location}
                  </a>
                </p>
              </div>
            </div>
            <p className="px-4 pt-4 text-[15px] leading-relaxed">
              I&apos;m a networking graduate looking for a{" "}
              <strong className="font-medium">network support or NOC role</strong>. I test and diagnose hardware at Geek Squad
              City. After work I run a Cisco and MikroTik home lab, and the labs I finish, I write up as guides.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4 pb-5 text-sm">
              <Link href={links.resume} className="font-medium underline underline-offset-4">Resume</Link>
              <ProtectedEmail label="Email" showCopy className="underline underline-offset-4" />
              <a href={links.github} target="_blank" rel="noopener" className="text-muted-foreground hover:text-foreground">GitHub</a>
              <a href={links.linkedin} target="_blank" rel="noopener" className="text-muted-foreground hover:text-foreground">LinkedIn</a>
              <a href={links.credly} target="_blank" rel="noopener" className="text-muted-foreground hover:text-foreground">Credly</a>
            </div>
          </Panel>

          {/* 2. numbers before anything else */}
          <Panel id="numbers">
            <ul className="grid grid-cols-2 sm:grid-cols-4">
              {numbers.map((n, i) => (
                <li
                  key={n.label}
                  className={[
                    "px-4 py-4",
                    i % 2 === 0 ? "border-r border-line" : "sm:border-r",
                    i < 2 ? "border-b border-line sm:border-b-0" : "",
                    i === 3 ? "sm:border-r-0" : "",
                  ].join(" ")}
                >
                  <div className="text-2xl font-medium tracking-tight tabular-nums">{n.value}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{n.label}</div>
                </li>
              ))}
            </ul>
          </Panel>
          <Separator />

          {/* 3. the lab, as one chain instead of a list of tool chips */}
          <Section id="stack" title="Home lab" more={homelabPage ? { href: homelabPage.url, label: "how it's built" } : undefined}>
            <p className="px-4 py-3 text-sm leading-relaxed">
              <span className="font-medium">MikroTik hAP ax2</span>
              <span className="text-muted-foreground"> (edge router: NAT, firewall) → </span>
              <span className="font-medium">Catalyst 3560-CX</span>
              <span className="text-muted-foreground"> (VLANs, trunks, inter-VLAN routing) → </span>
              <span className="font-medium">Proxmox VE</span>
              <span className="text-muted-foreground">, which hosts </span>
              <span className="font-medium">EVE-NG, Cisco CML, GitLab</span>
              <span className="text-muted-foreground"> and </span>
              <span className="font-medium">Prometheus with Grafana</span>
              <span className="text-muted-foreground"> for monitoring. Running since 2024; lab configs live in GitLab.</span>
            </p>
          </Section>
          <Separator />

          {/* 4. labs: the proof, as rows */}
          <Section id="lab-log" title="Labs" more={{ href: links.labs, label: `all ${guides} guides` }}>
            <ul>
              {LABS.map((l, i) => (
                <Row key={l.href} href={l.href} title={l.title} meta={l.date} extra={i >= 3}>
                  {l.line}
                </Row>
              ))}
            </ul>
          </Section>
          <Separator />

          {/* 5. projects: name, what it does, one fact */}
          <Section id="projects" title="Projects" more={{ href: links.projects, label: "all projects" }}>
            <ul>
              {projects.map((p) => (
                <Row key={p.name} href={p.page ?? p.docs ?? p.source ?? "#"} title={p.name} meta={p.kind}>
                  {PROJECT_FACTS[p.name] ?? p.description}
                </Row>
              ))}
            </ul>
          </Section>
          <Separator />

          {/* 6. certifications */}
          <Section id="certs" title="Certifications" more={{ href: links.credly, label: "badges on Credly" }}>
            <ul>
              {certs.map((c, i) => (
                <Row key={c.desc} extra={i >= 3} href={c.href ?? links.credly} title={c.desc} meta={c.date?.split(" · ")[0].replace("Issued ", "")} />
              ))}
            </ul>
          </Section>
          <Separator />

          {/* 7. experience: one line per role */}
          <Section id="experience" title="Experience" more={{ href: links.resume, label: "resume (PDF)" }}>
            <ul>
              {EXPERIENCE.map((e) => (
                <li key={e.role} className={`flex items-baseline gap-3 border-b border-line px-4 py-2.5 last:border-b-0${e.extra ? " zen-extra" : ""}`}>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{e.role}</span>
                    <span className="text-muted-foreground"> — {e.org}</span>
                    {e.detail ? <span className="zen-desc text-muted-foreground">: {e.detail}</span> : null}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{e.when}</span>
                </li>
              ))}
            </ul>
          </Section>
          <Separator />

          {/* 8. writing */}
          <Section id="blog" title="Writing" more={{ href: links.blog, label: "all posts" }}>
            <ul>
              {posts.slice(0, 6).map((p, i) => (
                <Row
                  key={p.url}
                  extra={i >= 3}
                  href={p.url}
                  title={p.title}
                  meta={p.date?.toLocaleDateString("en-CA", { month: "short", year: "numeric", timeZone: "UTC" })}
                />
              ))}
            </ul>
          </Section>
        </article>
      </main>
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
