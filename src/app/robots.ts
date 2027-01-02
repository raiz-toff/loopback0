import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/shared';

const DISALLOW_PRIVATE = [
  '/api/comments/',
  '/api/contact',
  '/api/gallery/',
  '/api/geo',
  '/api/postcard',
  '/api/resume',
  '/api/roadmap/revalidate',
  '/api/roadmap/save',
  '/api/search',
  '/roadmap/edit',
  '/demo-lab/',
  '/brand-lab/',
  '/github-profile.html',
];

export default function robots(): MetadataRoute.Robots {
  // Never allow preview or branch deployments to be indexed.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/roadmap/card'],
        disallow: DISALLOW_PRIVATE,
      },
      {
        // Allow AI search and answer engines to cite published writing and docs.
        userAgent: [
          'OAI-SearchBot',
          'ChatGPT-User',
          'Claude-SearchBot',
          'PerplexityBot',
        ],
        allow: ['/', '/llms.txt', '/llms-full.txt', '/api/roadmap/card'],
        disallow: DISALLOW_PRIVATE,
      },
      {
        // Disallow bulk AI model training scrapers.
        userAgent: [
          'GPTBot',
          'ClaudeBot',
          'CCBot',
          'Google-Extended',
          'Applebot-Extended',
        ],
        disallow: '/',
      },
    ],
    host: siteUrl.origin,
    sitemap: new URL('/sitemap.xml', siteUrl).toString(),
  };
}
