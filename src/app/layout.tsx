import type { Metadata } from "next";
import { Caveat, Figtree, Geist, Geist_Mono, JetBrains_Mono } from "next/font/google";
import { Provider } from "@/components/docs/provider";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { author, siteUrl, siteDescription } from "@/lib/shared";
import { siteOpenGraph, siteTitle } from "@/lib/site-metadata";
import { BottomNavProvider } from "@/components/bottom-nav/context";
import ScrollToTop from "@/components/scroll-to-top";
import DsNavbar from "@/components/ds-navbar";
import { ResumeLinks } from "@/components/resume-links";
import "./globals.css";

// Geist stays as the fallback behind the design system's faces (globals.css points
// --font-geist-sans at Figtree), so it is not preloaded.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// Decorative faces: not preloaded, so they don't compete with the LCP image
// and the body fonts. They still load as soon as text using them renders.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  preload: false,
});

// PersonalDesignSystem faces (globals.css "Design system"): Figtree is the site's text face, so
// it is preloaded; JetBrains Mono is for code and loads when a code block renders.
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], preload: false });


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
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description,
    images: "/social.png",
  },
  alternates: {
    types: { "application/rss+xml": "/rss.xml" },
  },
  // app/favicon.ico covers the classic path; these add the sharp variants.
  // The svg is scheme-aware (its tile swaps dark via an embedded media query).
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  other: {
    "darkreader-lock": "",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${caveat.variable} ${figtree.variable} ${jetbrainsMono.variable} h-full antialiased`}
      // The design system's styles are all scoped to html[data-ds] (globals.css). It began as a
      // preview behind ?ds=1; the attribute is now always set, so it is the site's design.
      data-ds="1"
      suppressHydrationWarning
    >
      <head>
        <meta name="darkreader-lock" />
        {/* data-home-view="full" marks a visitor who chose the full home view (the top bar shows
            its link icons only then). Set before first paint so the bar never jumps. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(location.pathname==='/full'||/(?:^|; )home-view=full/.test(document.cookie))document.documentElement.setAttribute('data-home-view','full')}catch(e){}})()`,
          }}
        />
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
              // Plain-HTTP origins (LAN dev) also lack ClipboardItem, which
              // Fumadocs' "Copy Markdown" uses. Copy its text/plain part as text.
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
        {/* RootProvider's next-themes reads the same localStorage "theme" key
            the old inline script wrote, so saved preferences carry over. */}
        <Provider>
          <BottomNavProvider>
            <DsNavbar />
            <ResumeLinks />
            {children}
            <ScrollToTop />
          </BottomNavProvider>
        </Provider>
        <Analytics />
        {/* Real-user Core Web Vitals (LCP, INP, CLS) per route. CrUX has
            too little traffic data for a personal site to report field data. */}
        <SpeedInsights />
      </body>
    </html>
  );
}

