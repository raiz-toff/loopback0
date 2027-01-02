import { absSiteUrl, escapeXml, FEED_CACHE_HEADER, getFeedEntries } from '@/lib/feeds';
import { author, siteDescription } from '@/lib/shared';

export const revalidate = false;

export function GET() {
  const entries = getFeedEntries();

  const items = entries
    .map((entry) =>
      [
        '    <item>',
        `      <title>${escapeXml(entry.title)}</title>`,
        `      <link>${escapeXml(entry.url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(entry.url)}</guid>`,
        `      <dc:creator>${escapeXml(author.name)}</dc:creator>`,
        entry.date ? `      <pubDate>${entry.date.toUTCString()}</pubDate>` : null,
        entry.description ? `      <description>${escapeXml(entry.description)}</description>` : null,
        ...entry.tags.map((tag) => `      <category>${escapeXml(tag)}</category>`),
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');

  const lastBuildDate = entries.find((p) => p.date)?.date?.toUTCString();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/css" href="/rss.css"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(author.name)} · Blog &amp; Lab Notes</title>
    <link>${escapeXml(absSiteUrl('/blog'))}</link>
    <description>${escapeXml(siteDescription)}</description>
    <language>en-ca</language>
${lastBuildDate ? `    <lastBuildDate>${lastBuildDate}</lastBuildDate>\n` : ''}    <atom:link href="${escapeXml(absSiteUrl('/rss.xml'))}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': FEED_CACHE_HEADER,
    },
  });
}
