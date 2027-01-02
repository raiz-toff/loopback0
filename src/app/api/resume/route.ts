import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { isFromOwnPage } from '@/lib/same-origin';

const DEFAULT_ACCESSORIES_REPO = 'raiz-toff/Portfolio-Cardsandaccessories';
const DEFAULT_RESUME_REPO_PATH = 'resume/Rajkumar_Neupane_Resume.pdf';
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function normalizeRepoSlug(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

/**
 * POST /api/resume — streams the resume PDF to the site's own download button.
 *
 * The PDF is not in this public repo or in `public/`, so no crawlable URL exists.
 * By default it is fetched server-side from `resume/Rajkumar_Neupane_Resume.pdf`
 * inside the private `POSTCARD_GITHUB_REPO` (`raiz-toff/Portfolio-Cardsandaccessories`)
 * authenticated with `RESUME_PDF_TOKEN` or `POSTCARD_GITHUB_TOKEN` (with optional
 * `RESUME_PDF_URL` override). In `next dev` without a remote token/URL, it falls
 * back to `private/Rajkumar_Neupane_Resume.pdf`.
 *
 * Requests must be same-origin and carry the `X-Resume-Request` header that
 * `downloadResume()` sets, which link-following scrapers do not send.
 *
 * @returns 200 with the PDF as an attachment; 403 for cross-site or
 *   header-less requests; 503 when no source is configured or reachable.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request, 'x-resume-request')) {
    return new Response('Forbidden', { status: 403 });
  }

  const pdf = await loadPdf();
  if (!pdf) {
    return new Response('Resume unavailable', { status: 503 });
  }

  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Rajkumar_Neupane_Resume.pdf"',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
    },
  });
}

function resolveRemoteResumeSource(): { url: string; token?: string } | null {
  const explicitUrl = process.env.RESUME_PDF_URL?.trim();
  const token = process.env.RESUME_PDF_TOKEN?.trim() || process.env.POSTCARD_GITHUB_TOKEN?.trim();

  if (explicitUrl) {
    return { url: explicitUrl, token };
  }

  if (token) {
    const rawRepo = process.env.POSTCARD_GITHUB_REPO?.trim() || DEFAULT_ACCESSORIES_REPO;
    const repo = normalizeRepoSlug(rawRepo);
    if (REPO_PATTERN.test(repo)) {
      return {
        url: `https://api.github.com/repos/${repo}/contents/${DEFAULT_RESUME_REPO_PATH}`,
        token,
      };
    }
  }

  return null;
}

/**
 * @returns The PDF bytes, or `null` when no source is configured or it fails.
 */
async function loadPdf(): Promise<ArrayBuffer | null> {
  const remote = resolveRemoteResumeSource();
  if (remote) {
    const headers: Record<string, string> = {};
    if (remote.token) headers.Authorization = `Bearer ${remote.token}`;
    // GitHub's contents API returns the raw file only with this media type.
    if (new URL(remote.url).hostname === 'api.github.com') {
      headers.Accept = 'application/vnd.github.raw';
      headers['X-GitHub-Api-Version'] = '2022-11-28';
      headers['User-Agent'] = 'rajkumarneupane-portfolio-resume';
    }
    const res = await fetch(remote.url, { headers, cache: 'no-store' });
    if (res.ok) return res.arrayBuffer();
  }

  if (process.env.NODE_ENV === 'development') {
    try {
      const file = await readFile(path.join(process.cwd(), 'private', 'Rajkumar_Neupane_Resume.pdf'));
      return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
    } catch {
      return null;
    }
  }

  return null;
}
