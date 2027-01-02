import { blog, postDate } from '@/lib/blog';
import { author, siteDescription, siteUrl } from '@/lib/shared';
import { isOverviewPage, source } from '@/lib/source';

export const revalidate = false;

const escape = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function GET() {
  const abs = (path: string) => new URL(path, siteUrl).toString();

  const blogEntries = blog.getPages().map((page) => ({
    url: abs(page.url),
    title: page.data.title ?? page.slugs[page.slugs.length - 1],
    description: page.data.description ?? '',
    tags: page.data.tags ?? [],
    date: postDate(page.data.date),
  }));

  const docEntries = source
    .getPages()
    .filter((page) => !isOverviewPage(page))
    .map((page) => ({
      url: abs(page.url),
      title: page.data.title,
      description: page.data.description ?? '',
      tags: page.data.tags ?? [],
      date: postDate(page.data.date),
    }))
    .filter((entry) => entry.date !== null);

  const entries = [...blogEntries, ...docEntries].sort(
    (a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0),
  );

  const items = entries
    .map((entry) =>
      [
        '    <item>',
        `      <title>${escape(entry.title)}</title>`,
        `      <link>${escape(entry.url)}</link>`,
        `      <guid isPermaLink="true">${escape(entry.url)}</guid>`,
        `      <dc:creator>${escape(author.name)}</dc:creator>`,
        entry.date ? `      <pubDate>${entry.date.toUTCString()}</pubDate>` : null,
        entry.description ? `      <description>${escape(entry.description)}</description>` : null,
        ...entry.tags.map((tag: string) => `      <category>${escape(tag)}</category>`),
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');

  const lastBuildDate = entries.find((p) => p.date)?.date?.toUTCString();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escape(author.name)} · Blog &amp; Lab Notes</title>
    <link>${escape(abs('/blog'))}</link>
    <description>${escape(siteDescription)}</description>
    <language>en-ca</language>
${lastBuildDate ? `    <lastBuildDate>${lastBuildDate}</lastBuildDate>\n` : ''}    <atom:link href="${escape(abs('/rss.xml'))}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
