import { absSiteUrl, escapeXml, FEED_CACHE_HEADER, getFeedEntries } from '@/lib/feeds';
import { author, siteDescription } from '@/lib/shared';

export const revalidate = false;

export function GET() {
  const entries = getFeedEntries();
  const latestUpdated =
    entries.find((e) => e.updated)?.updated?.toISOString() ?? new Date().toISOString();

  const items = entries
    .map((entry) => {
      const updated = (entry.updated ?? entry.date)?.toISOString() ?? latestUpdated;
      const published = entry.date?.toISOString();
      return [
        '  <entry>',
        `    <title>${escapeXml(entry.title)}</title>`,
        `    <id>${escapeXml(entry.url)}</id>`,
        `    <link href="${escapeXml(entry.url)}" rel="alternate" type="text/html"/>`,
        published ? `    <published>${published}</published>` : null,
        `    <updated>${updated}</updated>`,
        `    <author><name>${escapeXml(author.name)}</name><uri>${escapeXml(author.url)}</uri></author>`,
        entry.description ? `    <summary>${escapeXml(entry.description)}</summary>` : null,
        ...entry.tags.map((tag) => `    <category term="${escapeXml(tag)}"/>`),
        '  </entry>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/css" href="/rss.css"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en-CA">
  <title>${escapeXml(author.name)} · Blog &amp; Lab Notes</title>
  <subtitle>${escapeXml(siteDescription)}</subtitle>
  <id>${escapeXml(absSiteUrl('/atom.xml'))}</id>
  <link href="${escapeXml(absSiteUrl('/atom.xml'))}" rel="self" type="application/atom+xml"/>
  <link href="${escapeXml(absSiteUrl('/blog'))}" rel="alternate" type="text/html"/>
  <updated>${latestUpdated}</updated>
  <author>
    <name>${escapeXml(author.name)}</name>
    <uri>${escapeXml(author.url)}</uri>
  </author>
${items}
</feed>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      'Cache-Control': FEED_CACHE_HEADER,
    },
  });
}
