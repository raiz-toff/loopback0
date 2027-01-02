import { absSiteUrl, FEED_CACHE_HEADER, getFeedEntries } from '@/lib/feeds';
import { author, siteDescription } from '@/lib/shared';

export const revalidate = false;

export function GET() {
  const entries = getFeedEntries();

  const feed = {
    version: 'https://jsonfeed.org/version/1.1',
    title: `${author.name} · Blog & Lab Notes`,
    home_page_url: absSiteUrl('/'),
    feed_url: absSiteUrl('/feed.json'),
    description: siteDescription,
    language: 'en-CA',
    authors: [
      {
        name: author.name,
        url: author.url,
      },
    ],
    items: entries.map((entry) => ({
      id: entry.url,
      url: entry.url,
      title: entry.title,
      summary: entry.description || undefined,
      content_text: entry.description || entry.title,
      date_published: entry.date?.toISOString(),
      date_modified: entry.updated?.toISOString(),
      tags: entry.tags.length > 0 ? entry.tags : undefined,
    })),
  };

  return new Response(JSON.stringify(feed, null, 2), {
    headers: {
      'Content-Type': 'application/feed+json; charset=utf-8',
      'Cache-Control': FEED_CACHE_HEADER,
    },
  });
}
