import type { Metadata } from "next";
import Link from "next/link";
import { Barlow_Condensed, Figtree } from "next/font/google";
import RNMark from "@/components/rn-mark";
import ThemeToggle from "@/components/theme-toggle";
import { certInterfaces, identity, links, projects } from "@/data/profile";
import { getPosts } from "@/lib/blog-posts";
import { EmailButton, HideBottomNav, Ridges, type RidgeLayer } from "./parts";
import s from "./ds.module.css";

const figtree = Figtree({ subsets: ["latin"], weight: ["300", "400", "600", "700"], variable: "--ds-figtree" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: "700", variable: "--ds-barlow" });

export const metadata: Metadata = {
  title: "Design system demo",
  robots: { index: false, follow: false },
};

/* Ridge artwork. Rear layer first; each layer one Night stop darker. */
const heroRidges: RidgeLayer[] = [
  { fill: "var(--saffron-300)", points: "0 70%, 22% 46%, 38% 58%, 60% 22%, 78% 44%, 100% 30%, 100% 100%, 0 100%" },
  { fill: "var(--night-300)", points: "0 64%, 30% 50%, 52% 62%, 74% 40%, 100% 56%, 100% 100%, 0 100%" },
  { fill: "var(--night-500)", points: "0 72%, 18% 60%, 44% 74%, 70% 56%, 100% 70%, 100% 100%, 0 100%" },
  { fill: "var(--night-700)", points: "0 80%, 34% 70%, 60% 82%, 86% 72%, 100% 78%, 100% 100%, 0 100%" },
  { fill: "var(--leaf-700)", points: "0 88%, 40% 86%, 40% 100%, 0 100%" },
  { fill: "var(--night-900)", points: "0 92%, 40% 86%, 72% 94%, 100% 88%, 100% 100%, 0 100%" },
];

const bannerRidges: RidgeLayer[] = [
  { fill: "var(--saffron-300)", points: "0 100%, 46% 0, 100% 0, 100% 100%" },
  { fill: "var(--night-400)", points: "0 100%, 30% 62%, 54% 76%, 80% 40%, 100% 54%, 100% 100%" },
  { fill: "var(--night-950)", points: "0 100%, 34% 80%, 60% 90%, 100% 74%, 100% 100%" },
];

/* Thumbnails for items with no real picture yet. */
const thumbRidges: RidgeLayer[][] = [
  [
    { fill: "var(--saffron-300)", points: "0 60%, 34% 30%, 58% 52%, 100% 20%, 100% 100%, 0 100%" },
    { fill: "var(--glacier-400)", points: "0 74%, 40% 56%, 70% 70%, 100% 52%, 100% 100%, 0 100%" },
    { fill: "var(--night-700)", points: "0 86%, 30% 76%, 64% 88%, 100% 78%, 100% 100%, 0 100%" },
  ],
  [
    { fill: "var(--night-900)", points: "0 0, 100% 0, 100% 100%, 0 100%" },
    { fill: "var(--glacier-400)", points: "0 70%, 30% 40%, 56% 62%, 100% 30%, 100% 100%, 0 100%" },
    { fill: "var(--saffron-300)", points: "0 100%, 0 84%, 40% 72%, 100% 90%, 100% 100%" },
    { fill: "var(--night-600)", points: "0 92%, 60% 80%, 100% 96%, 100% 100%, 0 100%" },
  ],
  [
    { fill: "var(--night-600)", points: "0 0, 100% 0, 100% 100%, 0 100%" },
    { fill: "var(--saffron-300)", points: "0 64%, 44% 40%, 100% 66%, 100% 100%, 0 100%" },
    { fill: "var(--ember-500)", points: "62% 66%, 78% 54%, 100% 68%, 100% 100%, 62% 100%" },
    { fill: "var(--night-900)", points: "0 82%, 52% 72%, 100% 86%, 100% 100%, 0 100%" },
  ],
];

function firstSentence(text: string) {
  const end = text.indexOf(". ");
  return end === -1 ? text : text.slice(0, end + 1);
}

const dateFmt = new Intl.DateTimeFormat("en-CA", { month: "short", year: "numeric" });

/**
 * The home page rebuilt in the owner's personal design system, for review
 * before anything on the real site changes. Development only (see the
 * demo-lab layout).
 *
 * @returns The demo page.
 */
export default function DesignSystemDemo() {
  const posts = getPosts().slice(0, 4);
  const certs = certInterfaces.slice(0, 2);

  return (
    <div className={`${figtree.variable} ${barlow.variable} ${s.root}`}>
      <HideBottomNav />
      <div className={s.wrap}>
        <header className={s.header}>
          <Link href="/" className={`${s.brand} ${s.h4}`}>
            <RNMark className={s.mark} />
            {identity.name}
          </Link>
          <nav className={`${s.nav} ${s.bodySm}`} aria-label="Main">
            <Link href={links.labs} className={`${s.navLink} ${s.navHide}`}>Lab notes</Link>
            <Link href={links.projects} className={`${s.navLink} ${s.navHide}`}>Projects</Link>
            <Link href={links.blog} className={s.navLink}>Blog</Link>
            <Link href="/about" className={s.navLink}>About</Link>
            <ThemeToggle />
          </nav>
        </header>

        <main>
          <section className={s.heroGrid}>
            <div className={s.heroText}>
              <h1 className={s.hero}>Depot diagnostics by day. Enterprise labs by night.</h1>
              <p className={`${s.bodyLg} ${s.muted} ${s.measure}`}>
                CCNA and CCST certified, in Toronto. I test hardware at Geek Squad City and run a Cisco and
                MikroTik home lab. Looking for a network support or NOC role.
              </p>
              <div className={s.actions}>
                <Link href={links.labs} className={`${s.btn} ${s.primary}`}>Read the lab notes</Link>
                <Link href={links.projects} className={`${s.btn} ${s.outline}`}>See projects</Link>
              </div>
            </div>
            <Ridges className={s.art} layers={heroRidges} />
          </section>

          <section className={s.section} aria-labelledby="projects">
            <div className={s.sectionHead}>
              <h2 id="projects" className={s.h2}>Projects</h2>
              <Link href={links.projects} className={`${s.textLink} ${s.bodySm}`}>All projects</Link>
            </div>
            <div className={s.grid3}>
              {projects.map((p, i) => (
                <Link key={p.name} href={p.page ?? p.docs ?? p.source ?? "#"} className={s.card}>
                  <Ridges className={s.thumb} layers={thumbRidges[i % thumbRidges.length]} />
                  <span><span className={`${s.tag} ${s.label}`}>{p.kind}</span></span>
                  <h3 className={`${s.h4} ${s.cardTitle}`}>{p.name}</h3>
                  <p className={`${s.bodySm} ${s.cardMuted}`}>{firstSentence(p.description)}</p>
                </Link>
              ))}
            </div>
          </section>

          <section className={s.section} aria-labelledby="writing">
            <div className={s.sectionHead}>
              <h2 id="writing" className={s.h2}>Recent writing</h2>
              <Link href={links.blog} className={`${s.textLink} ${s.bodySm}`}>All posts</Link>
            </div>
            <div className={s.posts}>
              {posts.map((p, i) => (
                <Link key={p.url} href={p.url} className={s.post}>
                  <Ridges className={s.thumb} layers={thumbRidges[(i + 1) % thumbRidges.length]} />
                  <div className={s.postBody}>
                    {p.date ? <p className={`${s.caption} ${s.cardMuted}`}>{dateFmt.format(p.date)}</p> : null}
                    <h3 className={`${s.h4} ${s.cardTitle}`}>{p.title}</h3>
                    {p.description ? <p className={`${s.bodySm} ${s.cardMuted}`}>{p.description}</p> : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className={s.section} aria-labelledby="certs">
            <div className={s.sectionHead}>
              <h2 id="certs" className={s.h2}>Certifications</h2>
              <a href={links.credly} className={`${s.textLink} ${s.bodySm}`}>On Credly</a>
            </div>
            <div className={s.grid2}>
              {certs.map((c, i) => (
                <a key={c.desc} href={c.href} className={`${s.card} ${s.cert}`}>
                  <span
                    className={s.certBlock}
                    style={{ background: i === 0 ? "var(--night-600)" : "var(--glacier-500)" }}
                    aria-hidden
                  />
                  <span className={s.postBody}>
                    <span className={`${s.h4} ${s.cardTitle}`}>{c.desc.split(" — ")[0]}</span>
                    <span className={`${s.bodySm} ${s.cardMuted}`}>{c.desc.split(" — ")[1]}</span>
                    {c.date ? <span className={`${s.caption} ${s.cardMuted}`}>{c.date.split(" · ")[0]}</span> : null}
                  </span>
                </a>
              ))}
            </div>
          </section>

          <section className={s.banner} aria-labelledby="hire">
            <Ridges className={s.bannerArt} layers={bannerRidges} />
            <div className={s.bannerText}>
              <h2 id="hire" className={s.displayMd}>Open to network support and NOC roles</h2>
              <p className={`${s.body} ${s.bannerSub}`}>Based in Toronto. The email address loads when you press the button.</p>
              <div className={s.actions}>
                <EmailButton />
                <a href={links.linkedin} className={`${s.btn} ${s.onNight}`}>LinkedIn</a>
              </div>
            </div>
          </section>
        </main>

        <footer className={`${s.footer} ${s.caption} ${s.muted}`}>
          Demo of the personal design system. Nothing on the real site has changed.
        </footer>
      </div>
    </div>
  );
}
