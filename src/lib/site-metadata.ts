import type { Metadata } from 'next';
import { siteDescription } from '@/lib/shared';

/** Default page title: name + real credentials and focus. */
export const siteTitle = 'Rajkumar Neupane · CCNA · Home Lab & Network Notes';

/** Public X (Twitter) handle for card attribution. */
export const twitterHandle = '@Raiztoff';

/**
 * Resolves a frontmatter `cover` to a social-card-safe raster URL (`/...` or `https://...`),
 * rejecting empty strings, relative MDX paths (`./images/...`), and `.svg` files that
 * X, LinkedIn, Slack, and Discord refuse to render.
 */
export function resolveOgCover(cover: string | null | undefined, fallback: string): string {
  const trimmed = cover?.trim();
  if (!trimmed) return fallback;
  if (!trimmed.startsWith('/') && !/^https?:\/\//i.test(trimmed)) return fallback;
  if (/\.svg(?:[?#]|$)/i.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Site-wide Open Graph defaults. Used by the root layout, and spread by any page
 * that sets its own `openGraph` (a page's openGraph replaces the layout's whole
 * object, so it must carry these fields itself).
 */
export const siteOpenGraph = {
  type: 'website',
  locale: 'en_CA',
  siteName: 'Rajkumar Neupane',
  title: siteTitle,
  description: siteDescription,
  images: [
    {
      url: '/social.png',
      width: 2848,
      height: 1504,
      alt: 'RN monogram built from the 8 twisted-pair conductors in T568B order - Rajkumar Neupane',
    },
  ],
} satisfies NonNullable<Metadata['openGraph']>;

/** Site-wide Twitter/X card defaults. */
export const siteTwitter = {
  card: 'summary_large_image',
  site: twitterHandle,
  creator: twitterHandle,
  title: siteTitle,
  description: siteDescription,
  images: ['/social.png'],
} satisfies NonNullable<Metadata['twitter']>;
