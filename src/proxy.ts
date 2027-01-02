import { NextRequest, NextResponse } from 'next/server';
import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import { docsContentRoute, docsRoute } from '@/lib/shared';

const { rewrite: rewriteDocs } = rewritePath(
  `${docsRoute}{/*path}`,
  `${docsContentRoute}{/*path}/content.md`,
);
const { rewrite: rewriteDocsSuffix } = rewritePath(
  `${docsRoute}{/*path}.md`,
  `${docsContentRoute}{/*path}/content.md`,
);

function publicMarkdownAlternate(pathname: string): string {
  if (pathname === '/') return '/index.md';
  const clean = pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  return `${clean}.md`;
}

// Negotiated routes can answer with HTML or Markdown depending on Accept, so
// shared caches (Vercel's CDN included) must key on Accept. Also emit
// IETF AIPREF Content-Signal and Markdown Link discovery headers.
function attachNegotiationHeaders(response: NextResponse, pathname: string) {
  response.headers.append('Vary', 'Accept');
  response.headers.set('Content-Signal', 'search=yes, ai-input=yes, ai-train=no');
  response.headers.set(
    'Link',
    `<${publicMarkdownAlternate(pathname)}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"`,
  );
  return response;
}

function resolveExplicitMarkdownPath(pathname: string): string | null {
  if (pathname === '/index.md') return '/llms.mdx/site/home';
  if (pathname === '/about.md') return '/llms.mdx/site/about';
  if (pathname === '/blog.md') return '/llms.mdx/site/blog';
  if (pathname === '/docs.md') return `${docsContentRoute}/labs/content.md`;

  const blogMatch = pathname.match(/^\/blog\/([^/]+)\.md$/);
  if (blogMatch) return `/llms.mdx/site/blog/${blogMatch[1]}`;

  return rewriteDocsSuffix(pathname) || null;
}

function resolveNegotiatedMarkdownPath(pathname: string): string | null {
  if (pathname === '/') return '/llms.mdx/site/home';
  if (pathname === '/about') return '/llms.mdx/site/about';
  if (pathname === '/blog') return '/llms.mdx/site/blog';
  if (pathname === '/docs') return `${docsContentRoute}/labs/content.md`;

  const blogMatch = pathname.match(/^\/blog\/([^/]+)$/);
  if (blogMatch && blogMatch[1] !== 'tags') {
    return `/llms.mdx/site/blog/${blogMatch[1]}`;
  }

  return rewriteDocs(pathname) || null;
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const explicitTarget = resolveExplicitMarkdownPath(pathname);
  if (explicitTarget) {
    const res = NextResponse.rewrite(new URL(explicitTarget, request.nextUrl));
    res.headers.set('Content-Signal', 'search=yes, ai-input=yes, ai-train=no');
    return res;
  }

  if (isMarkdownPreferred(request)) {
    const negotiatedTarget = resolveNegotiatedMarkdownPath(pathname);
    if (negotiatedTarget) {
      return attachNegotiationHeaders(
        NextResponse.rewrite(new URL(negotiatedTarget, request.nextUrl)),
        pathname,
      );
    }
  }

  return attachNegotiationHeaders(NextResponse.next(), pathname);
}

// Keep as a static literal array (Next.js parses matcher at build time).
export const config = {
  matcher: [
    '/',
    '/index.md',
    '/about',
    '/about.md',
    '/blog',
    '/blog.md',
    '/blog/:path*',
    '/docs',
    '/docs.md',
    '/docs/:path*',
  ],
};
