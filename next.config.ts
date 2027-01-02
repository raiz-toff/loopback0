import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

// Files in public/ keep their names across deploys, so they can't be
// `immutable`. Browsers keep them a day, then revalidate in the background
// for a week. The CDN keeps them for a year, and every Vercel deploy starts
// with a fresh CDN cache, so a replaced file still goes live on the next deploy.
const PUBLIC_ASSET_CACHE =
  "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800";

// Static export was dropped when the docs merged in: search (/api/search),
// markdown content negotiation (proxy.ts), and OG generation need a server.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Dev-only: hosts this machine is reached by when previewing from a phone or
  // another device. Set DEV_ALLOWED_ORIGINS in .env.local (comma-separated); the
  // addresses stay out of this public repo.
  allowedDevOrigins: (process.env.DEV_ALLOWED_ORIGINS ?? "").split(",").map((h) => h.trim()).filter(Boolean),
  images: {
    // AVIF first (~20% smaller than WebP); browsers without it get WebP.
    formats: ["image/avif", "image/webp"],
    // Optimized variants are keyed by source URL + width; 31 days instead of
    // the 4-hour default avoids re-encoding multi-MB originals.
    minimumCacheTTL: 2678400,
  },
  // There is no resume page: links to /resume download the PDF (components/resume-links.tsx).
  // A visit that reaches the server anyway (no JS, a new tab, an old bookmark) lands on home.
  async redirects() {
    return [
      { source: "/resume", destination: "/", permanent: false },
      { source: "/full", destination: "/", permanent: false },
      { source: "/story", destination: "/about", permanent: true },
      { source: "/blog/marrow", destination: "/docs/projects/marrow", permanent: true },
      { source: "/blog/milewage", destination: "/docs/projects/milewage", permanent: true },
      { source: "/docs/projects/milewage/:path+", destination: "/docs/projects/milewage", permanent: true },
      { source: "/blog/comma", destination: "/docs/projects/comma", permanent: true },
      { source: "/blog/eve-ng-setup-in-proxmox", destination: "/docs/labs/homelab-setup/eve-ng-setup-in-proxmox", permanent: true },
      { source: "/blog/setup-cml-in-proxmox-server", destination: "/docs/labs/homelab-setup/setup-cml-in-proxmox-server", permanent: true },
      { source: "/blog/how-to-setup-linux-image", destination: "/docs/labs/homelab-setup/how-to-setup-linux-image", permanent: true },
      { source: "/blog/node-not-starting-in-eve-ng", destination: "/docs/labs/homelab-setup/node-not-starting-in-eve-ng", permanent: true },
      { source: "/blog/proxmox-problems-and-solutions", destination: "/docs/labs/homelab-setup/proxmox-problems-and-solutions", permanent: true },
      { source: "/blog/kiosk-mode-in-fedora-server", destination: "/docs/labs/homelab-setup/kiosk-mode-in-fedora-server", permanent: true },
      { source: "/blog/setting-up-gitlab", destination: "/docs/labs/homelab-setup/setting-up-gitlab", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      // Agents asking for Markdown on a path that matches nothing get a
      // Markdown 404 (from app/not-found.md) instead of the HTML 404 page.
      // Docs URLs are handled earlier by proxy.ts and never reach this.
      fallback: [
        {
          source: "/:path*",
          destination: "/not-found.md",
          has: [
            {
              type: "header",
              key: "accept",
              value: "(?<accept>.*text/markdown.*)",
            },
          ],
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
      {
        // Prevent *.vercel.app deployment domains from competing with www.rajkumarneupane.com in Google Search.
        source: "/:path*",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Standalone iframe diagrams and helper HTML files should not rank ahead of their host lab/project pages.
        source: "/projects/network-map/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/github-profile.html",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Negotiated routes answer with HTML or Markdown depending on Accept (proxy.ts),
        // so shared caches must key on Accept.
        source: "/",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/about",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/blog",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/blog/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/docs/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/docs",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source:
          "/:path(.*\\.(?:jpg|jpeg|png|webp|avif|gif|svg|ico|woff2|mp4|webm))",
        headers: [{ key: "Cache-Control", value: PUBLIC_ASSET_CACHE }],
      },
    ];
  },
};

export default withMDX(nextConfig);
