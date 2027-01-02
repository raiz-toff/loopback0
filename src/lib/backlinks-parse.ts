export interface BacklinkItem {
  url: string;
  title: string;
  kind: 'Blog' | 'Lab' | 'Project' | 'Docs';
}

const STARLIGHT_PREFIX = /^\/(labs|projects|ccna-labs)(\/|$)/;
const MD_LINK_RE = /\[[^\]]+\]\((\/[^)\s]+)\)/g;
const JSX_HREF_RE = /href=["'](\/[^"'\s]+)["']/g;

/**
 * Normalizes an internal link path (rewriting Starlight-style `/labs/...`,
 * `/projects/...`, `/ccna-labs/...` to `/docs/...`, stripping hashes, queries,
 * and trailing slashes).
 */
export function normalizeInternalTarget(raw: string): string | null {
  const clean = raw.split('#')[0]?.split('?')[0]?.trim() ?? '';
  if (!clean.startsWith('/') || clean.startsWith('//')) return null;
  const rewritten = STARLIGHT_PREFIX.test(clean) ? `/docs${clean}` : clean;
  const trimmed = rewritten.length > 1 ? rewritten.replace(/\/+$/, '') : rewritten;
  if (trimmed.startsWith('/docs/') || trimmed.startsWith('/blog/') || trimmed === '/docs' || trimmed === '/blog') {
    return trimmed;
  }
  return null;
}

/** Extracts unique normalized internal link targets from raw/processed MDX text. */
export function extractInternalLinks(text: string): string[] {
  const out = new Set<string>();
  for (const re of [MD_LINK_RE, JSX_HREF_RE]) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const target = normalizeInternalTarget(m[1]!);
      if (target) out.add(target);
    }
  }
  return Array.from(out);
}
