import { blog, postDate } from '@/lib/blog';
import { siteUrl } from '@/lib/shared';
import { isOverviewPage, source } from '@/lib/source';

export interface FeedEntry {
  url: string;
  title: string;
  description: string;
  tags: string[];
  date: Date | null;
  updated: Date | null;
}

export const absSiteUrl = (path: string) => new URL(path, siteUrl).toString();

export const escapeXml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

/**
 * Returns all published blog posts and dated docs/labs sorted newest first
 * for `/rss.xml`, `/atom.xml`, and `/feed.json`.
 */
export function getFeedEntries(): FeedEntry[] {
  const blogEntries: FeedEntry[] = blog.getPages().map((page) => {
    const published = postDate(page.data.date);
    const modified = page.data.lastModified ?? published;
    return {
      url: absSiteUrl(page.url),
      title: page.data.title ?? page.slugs[page.slugs.length - 1],
      description: page.data.description ?? '',
      tags: page.data.tags ?? [],
      date: published,
      updated: modified,
    };
  });

  const docEntries: FeedEntry[] = source
    .getPages()
    .filter((page) => !isOverviewPage(page))
    .map((page) => {
      const published = postDate(page.data.date);
      const modified = page.data.lastModified ?? published;
      return {
        url: absSiteUrl(page.url),
        title: page.data.title,
        description: page.data.description ?? '',
        tags: page.data.tags ?? [],
        date: published,
        updated: modified,
      };
    })
    .filter((entry) => entry.date !== null);

  return [...blogEntries, ...docEntries].sort(
    (a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0),
  );
}

export const FEED_CACHE_HEADER =
  'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';
