import { blog } from './blog';
import { source } from './source';
import {
  extractInternalLinks,
  normalizeInternalTarget,
  type BacklinkItem,
} from './backlinks-parse';

export { extractInternalLinks, normalizeInternalTarget, type BacklinkItem };

function classifyUrl(url: string): BacklinkItem['kind'] {
  if (url.startsWith('/blog/')) return 'Blog';
  if (url.startsWith('/docs/projects/')) return 'Project';
  if (url.startsWith('/docs/labs/') || url.startsWith('/docs/ccna-labs/')) return 'Lab';
  return 'Docs';
}

let cachedIndexPromise: Promise<Map<string, BacklinkItem[]>> | null = null;

async function buildBacklinksIndex(): Promise<Map<string, BacklinkItem[]>> {
  const index = new Map<string, Map<string, BacklinkItem>>();

  const addEdge = (targetUrl: string, from: BacklinkItem) => {
    if (targetUrl === from.url) return;
    let bucket = index.get(targetUrl);
    if (!bucket) {
      bucket = new Map();
      index.set(targetUrl, bucket);
    }
    bucket.set(from.url, from);
  };

  const docPages = source.getPages();
  const blogPages = blog.getPages();

  await Promise.all([
    ...docPages.map(async (page) => {
      const raw = await page.data.getText('raw');
      const from: BacklinkItem = {
        url: page.url,
        title: page.data.title,
        kind: classifyUrl(page.url),
      };
      for (const target of extractInternalLinks(raw)) {
        addEdge(target, from);
      }
    }),
    ...blogPages.map(async (page) => {
      const raw = await page.data.getText('raw');
      const from: BacklinkItem = {
        url: page.url,
        title: page.data.title,
        kind: 'Blog',
      };
      for (const target of extractInternalLinks(raw)) {
        addEdge(target, from);
      }
    }),
  ]);

  const result = new Map<string, BacklinkItem[]>();
  for (const [target, bucket] of index) {
    result.set(
      target,
      Array.from(bucket.values()).sort((a, b) => a.title.localeCompare(b.title)),
    );
  }
  return result;
}

/**
 * Returns every published blog post, lab, or doc page that links to `url`.
 */
export async function getBacklinks(url: string): Promise<BacklinkItem[]> {
  const normalized = normalizeInternalTarget(url) ?? url;
  if (!cachedIndexPromise) {
    cachedIndexPromise = buildBacklinksIndex();
  }
  const index = await cachedIndexPromise;
  return index.get(normalized) ?? [];
}
