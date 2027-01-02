import { describe, expect, it } from 'vitest';
import { extractInternalLinks, normalizeInternalTarget } from './backlinks-parse';

describe('backlinks internal link extraction', () => {
  it('rewrites Starlight-style doc prefixes and strips hashes and trailing slashes', () => {
    expect(normalizeInternalTarget('/labs/my-homelab/#vlan-30')).toBe('/docs/labs/my-homelab');
    expect(normalizeInternalTarget('/projects/marrow/')).toBe('/docs/projects/marrow');
    expect(normalizeInternalTarget('/ccna-labs/security/acls?tab=ios')).toBe('/docs/ccna-labs/security/acls');
    expect(normalizeInternalTarget('/blog/ccna-journey#exam-day')).toBe('/blog/ccna-journey');
    expect(normalizeInternalTarget('https://example.com/blog/test')).toBeNull();
  });

  it('extracts unique markdown and JSX internal links', () => {
    const mdx = `
      See my [CCNA notes](/blog/ccna-journey) and [homelab](/labs/my-homelab#rack).
      <Link href="/docs/projects/marrow">Marrow</Link>
      Duplicate [CCNA](/blog/ccna-journey#top) and external [Cisco](https://cisco.com).
    `;
    expect(extractInternalLinks(mdx)).toEqual([
      '/blog/ccna-journey',
      '/docs/labs/my-homelab',
      '/docs/projects/marrow',
    ]);
  });
});
