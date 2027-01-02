import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractInternalLinks } from './backlinks-parse';

const ROOT = process.cwd();

function walkMdx(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walkMdx(full, out);
    else if (/\.(mdx?|md)$/.test(name)) out.push(full);
  }
  return out;
}

describe('SEO, security.txt, manifest, and internal content links', () => {
  it('serves a valid RFC 9116 security.txt with zero mailto: literals and >= 30 days before expiry', () => {
    const secPath = path.join(ROOT, 'public/.well-known/security.txt');
    expect(existsSync(secPath)).toBe(true);
    const body = readFileSync(secPath, 'utf8');
    expect(body).not.toMatch(/mailto:/i);
    expect(body).toMatch(/^Contact:\s+https:\/\/www\.rajkumarneupane\.com\/contact$/m);

    const match = body.match(/^Expires:\s+(.+)$/m);
    expect(match).not.toBeNull();
    const expiresMs = Date.parse(match![1]!.trim());
    expect(Number.isNaN(expiresMs)).toBe(false);
    const daysLeft = (expiresMs - Date.now()) / (1000 * 60 * 60 * 24);
    expect(daysLeft).toBeGreaterThanOrEqual(30);
  });

  it('uses zero-chroma #0A0A0A / #FFFFFF colors in public/site.webmanifest', () => {
    const manifest = JSON.parse(
      readFileSync(path.join(ROOT, 'public/site.webmanifest'), 'utf8'),
    ) as { theme_color: string; background_color: string; lang: string };
    expect(manifest.lang).toBe('en-CA');
    expect(manifest.theme_color).toBe('#0A0A0A');
    expect(manifest.background_color).toBe('#FFFFFF');
  });

  it('resolves every cover, coverDark, and internal /docs or /blog link across published content', () => {
    const docFiles = walkMdx(path.join(ROOT, 'content/docs'));
    const blogFiles = walkMdx(path.join(ROOT, 'content/blog'));

    const validUrls = new Set<string>(['/docs', '/blog', '/docs/labs', '/docs/projects', '/docs/ccna-labs']);
    const registerFile = (file: string, base: string, rootDir: string) => {
      const rel = path.relative(rootDir, file).replace(/\\/g, '/').replace(/\.(mdx?|md)$/, '');
      const slug = rel.replace(/\/index$/, '');
      validUrls.add(slug ? `${base}/${slug}` : base);
    };

    for (const f of docFiles) registerFile(f, '/docs', path.join(ROOT, 'content/docs'));
    for (const f of blogFiles) registerFile(f, '/blog', path.join(ROOT, 'content/blog'));

    const missing: string[] = [];

    for (const f of [...docFiles, ...blogFiles]) {
      const raw = readFileSync(f, 'utf8');
      const fm = (raw.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || '';
      if (/^draft:\s*true/m.test(fm)) continue;

      for (const field of ['cover', 'coverDark', 'topology']) {
        const m = fm.match(new RegExp(`^${field}:\\s*["']?([^"'\\r\\n]+)["']?`, 'm'));
        if (m) {
          const val = m[1]!.trim();
          if (val.startsWith('/')) {
            const target = path.join(ROOT, 'public', val.replace(/^\/+/, ''));
            if (!existsSync(target)) {
              missing.push(`${path.relative(ROOT, f)} -> missing ${field}: ${val}`);
            }
          }
        }
      }

      const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
      for (const link of extractInternalLinks(body)) {
        const isAsset = /\.[a-z0-9]{2,5}$/i.test(link);
        if (isAsset) {
          if (!existsSync(path.join(ROOT, 'public', link.replace(/^\/+/, '')))) {
            missing.push(`${path.relative(ROOT, f)} -> missing public asset: ${link}`);
          }
        } else if (!validUrls.has(link)) {
          missing.push(`${path.relative(ROOT, f)} -> broken internal link: ${link}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
