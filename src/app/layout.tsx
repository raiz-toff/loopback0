import type { Metadata } from "next";
import { Caveat } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { GeistSerif } from "geist/font/serif/variable";
import { Provider } from "@/components/docs/provider";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { author, siteUrl, siteDescription } from "@/lib/shared";
import { siteOpenGraph, siteTitle, siteTwitter } from "@/lib/site-metadata";
import { BottomNavProvider } from "@/components/bottom-nav/context";
import ScrollToTop from "@/components/scroll-to-top";
import DsNavbar from "@/components/ds-navbar";
import type { CommandDocItem } from "@/components/command-menu";
import { ResumeLinks } from "@/components/resume-links";
import { getPosts } from "@/lib/blog-posts";
import { isOverviewPage, source } from "@/lib/source";
import "./globals.css";

// Decorative handwritten face: not preloaded, so it doesn't compete with LCP
// and body fonts. Loads only when handwritten notes render.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  preload: false,
});

const description = siteDescription;

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: siteTitle,
    template: "%s · Rajkumar Neupane",
  },
  description,
  authors: [{ name: author.name, url: author.url }],
  creator: author.name,
  openGraph: siteOpenGraph,
  twitter: siteTwitter,
  alternates: {
    types: {
      "application/rss+xml": "/rss.xml",
      "application/atom+xml": "/atom.xml",
      "application/feed+json": "/feed.json",
      "text/markdown": "/llms.txt",
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg?v=2", type: "image/svg+xml", sizes: "any" },
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  other: {
    "darkreader-lock": "",
  },
};

function buildSearchDocs(): CommandDocItem[] {
  const items: CommandDocItem[] = [];

  for (const page of source.getPages()) {
    if (isOverviewPage(page)) continue;
    if (/^\/docs\/(labs|ccna-labs)\//.test(page.url)) {
      const hint = page.url.startsWith("/docs/ccna-labs/") ? "CCNA lab" : "Lab";
      items.push({
        title: page.data.title,
        href: page.url,
        category: "lab",
        hint,
      });
    } else if (page.url.startsWith("/docs/projects/")) {
      items.push({
        title: page.data.title,
        href: page.url,
        category: "project",
        hint: "Docs",
      });
    }
  }

  for (const post of getPosts()) {
    items.push({
      title: post.title,
      href: post.url,
      category: "blog",
      hint: post.date?.toLocaleDateString("en-CA", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
    });
  }

  return items;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const searchDocs = buildSearchDocs();

  return (
    <html
      lang="en-CA"
      data-scroll-behavior="smooth"
      className={`${GeistSans.variable} ${GeistMono.variable} ${GeistSerif.variable} ${caveat.variable} h-full antialiased`}
      data-ds="1"
      suppressHydrationWarning
    >
      <head>
        <meta name="darkreader-lock" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined' && !navigator.clipboard) {
                navigator.clipboard = {
                  writeText: function(text) {
                    return new Promise(function(resolve, reject) {
                      try {
                        var ta = document.createElement('textarea');
                        ta.value = text;
                        ta.style.position = 'fixed';
                        ta.style.top = '0';
                        ta.style.left = '0';
                        ta.style.opacity = '0';
                        document.body.appendChild(ta);
                        ta.focus();
                        ta.select();
                        var success = document.execCommand('copy');
                        document.body.removeChild(ta);
                        if (success) { resolve(); } else { reject(new Error('execCommand copy failed')); }
                      } catch (err) {
                        reject(err);
                      }
                    });
                  },
                  readText: function() {
                    return Promise.resolve('');
                  }
                };
              }
              if (typeof window !== 'undefined' && typeof window.ClipboardItem === 'undefined') {
                window.ClipboardItem = function(items) { this.items = items; };
                navigator.clipboard.write = function(entries) {
                  var item = entries && entries[0] && entries[0].items;
                  if (!item || !item['text/plain']) return Promise.reject(new Error('Nothing to copy'));
                  return Promise.resolve(item['text/plain']).then(function(v) {
                    return typeof v === 'string' ? v : v.text();
                  }).then(function(text) { return navigator.clipboard.writeText(text); });
                };
              }
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col pb-16 sm:pb-0" suppressHydrationWarning>
        <Provider>
          <BottomNavProvider>
            <DsNavbar searchDocs={searchDocs} />
            <ResumeLinks />
            {children}
            <ScrollToTop />
          </BottomNavProvider>
        </Provider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
