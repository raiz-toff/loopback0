import { docs } from 'collections/server';
import { loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { docsContentRoute, docsImageRoute, docsRoute, siteUrl } from './shared';
import { getOverviewMarkdown } from './overview-markdown';
import { formatTopologyMarkdown } from './topology-summary';

// Hide pages marked `draft: true` in frontmatter from the sidebar, root
// switcher, and routes — mirrors Starlight's draft behaviour.
const fumadocsSource = docs.toFumadocsSource();

// 1. drop draft pages
const published = fumadocsSource.files.filter(
  (file) =>
    !(file.type === 'page' && (file.data as { draft?: boolean }).draft === true),
);

// 2. drop meta.json for folders left with no published pages, otherwise an
//    all-draft folder (e.g. Mega Lab) would still render as an empty shell.
const liveDirs = new Set<string>(['']);
for (const file of published) {
  if (file.type !== 'page') continue;
  const parts = file.path.split('/');
  parts.pop(); // filename
  for (let i = parts.length; i >= 0; i--) liveDirs.add(parts.slice(0, i).join('/'));
}
const publishedSource = {
  ...fumadocsSource,
  files: published.filter((file) => {
    if (file.type !== 'meta') return true;
    const parts = file.path.split('/');
    parts.pop(); // meta.json
    return liveDirs.has(parts.join('/'));
  }),
};

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader({
  baseUrl: docsRoute,
  source: publishedSource,
  plugins: [lucideIconsPlugin()],
});

export function getPageImage(page: (typeof source)['$inferPage']) {
  const segments = [...page.slugs, 'image.png'];

  return {
    segments,
    url: `${docsImageRoute}/${segments.join('/')}`,
  };
}

/**
 * True only for section/series overview pages (an `index.md(x)` file that has child
 * pages beneath its URL), never for standalone folder-based lab or project pages
 * like `labs/multi-vendor/index.mdx` or `projects/milewage/index.mdx`.
 */
export function isOverviewPage(page: (typeof source)['$inferPage']): boolean {
  return (
    /(?:^|\/)index\.mdx?$/.test(page.path) &&
    source.getPages().some((p) => p.url.startsWith(`${page.url}/`))
  );
}

export function getPageMarkdownUrl(page: (typeof source)['$inferPage']) {
  const segments = [...page.slugs, 'content.md'];

  return {
    segments,
    url: `${docsContentRoute}/${segments.join('/')}`,
  };
}

const OVERVIEW_COMPONENT_RE =
  /^<(?:ProjectGrid|LabsOverview|CcnaOverview|MileWageOverview|CommaOverview|VlanLabsOverview|WindowsLabsOverview|HomelabSetupOverview)\s*\/>$/gm;

function unwrapMermaidJsx(md: string): string {
  return md.replace(/<Mermaid\s+chart="([\s\S]*?)"\s*\/>/g, (_, raw: string) => {
    const chart = raw
      .replace(/\\n/g, '\n')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
    return `\`\`\`mermaid\n${chart.trim()}\n\`\`\``;
  });
}

export async function getLLMText(page: (typeof source)['$inferPage']) {
  const rawProcessed = await page.data.getText('processed');
  const overviewMd = getOverviewMarkdown(page.url);
  const body = unwrapMermaidJsx(
    overviewMd
      ? rawProcessed.replace(OVERVIEW_COMPONENT_RE, overviewMd)
      : rawProcessed,
  ).trim();

  const metaLines: string[] = [];
  if (page.data.date) {
    metaLines.push(`- **Date:** ${new Date(page.data.date).toISOString().slice(0, 10)}`);
  }
  if (page.data.tags?.length) {
    metaLines.push(`- **Tags:** ${page.data.tags.join(', ')}`);
  }
  if (page.data.outcome) {
    metaLines.push(`- **Outcome:** ${page.data.outcome}`);
  }
  if (page.data.needs) {
    metaLines.push(`- **Prerequisites:** ${page.data.needs}`);
  }
  if (page.data.covers?.length) {
    metaLines.push(`- **Covers:** ${page.data.covers.join('; ')}`);
  }
  if (page.data.links?.length) {
    metaLines.push(
      `- **Links:** ${page.data.links.map((l: { name: string; url: string }) => `[${l.name}](${l.url})`).join(' · ')}`,
    );
  }

  const topologyMd = formatTopologyMarkdown(page.data.topology, siteUrl);

  return [
    `# ${page.data.title} (${new URL(page.url, siteUrl).toString()})`,
    '',
    ...(page.data.description ? [`> ${page.data.description}`, ''] : []),
    ...(metaLines.length > 0 ? [...metaLines, ''] : []),
    ...(topologyMd ? [topologyMd, ''] : []),
    body,
  ]
    .join('\n')
    .trim();
}
