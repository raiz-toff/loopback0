import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

describe('POST /api/resume', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    delete process.env.RESUME_PDF_URL;
    delete process.env.RESUME_PDF_TOKEN;
    delete process.env.POSTCARD_GITHUB_REPO;
    delete process.env.POSTCARD_GITHUB_TOKEN;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('rejects requests without same-origin X-Resume-Request header', async () => {
    const req = new Request('https://www.rajkumarneupane.com/api/resume', {
      method: 'POST',
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it('fetches resume/Rajkumar_Neupane_Resume.pdf from Portfolio-Cardsandaccessories using POSTCARD_GITHUB_TOKEN by default', async () => {
    process.env.POSTCARD_GITHUB_REPO = 'https://github.com/raiz-toff/Portfolio-Cardsandaccessories.git';
    process.env.POSTCARD_GITHUB_TOKEN = 'ghp_test_shared_token';

    const fakePdf = new TextEncoder().encode('%PDF-1.7 test');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(fakePdf, { status: 200 }),
    );

    const req = new Request('https://www.rajkumarneupane.com/api/resume', {
      method: 'POST',
      headers: {
        Origin: 'https://www.rajkumarneupane.com',
        'Sec-Fetch-Site': 'same-origin',
        'X-Resume-Request': '1',
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Content-Disposition')).toContain('Rajkumar_Neupane_Resume.pdf');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchSpy.mock.calls[0]!;
    expect(calledUrl).toBe(
      'https://api.github.com/repos/raiz-toff/Portfolio-Cardsandaccessories/contents/resume/Rajkumar_Neupane_Resume.pdf',
    );
    expect((calledInit?.headers as Record<string, string>).Authorization).toBe(
      'Bearer ghp_test_shared_token',
    );
    expect((calledInit?.headers as Record<string, string>).Accept).toBe(
      'application/vnd.github.raw',
    );
  });

  it('honors explicit RESUME_PDF_URL and RESUME_PDF_TOKEN overrides when set', async () => {
    process.env.RESUME_PDF_URL =
      'https://api.github.com/repos/raiz-toff/Portfolio-Cardsandaccessories/contents/resume/Custom.pdf';
    process.env.RESUME_PDF_TOKEN = 'ghp_override_token';
    process.env.POSTCARD_GITHUB_TOKEN = 'ghp_shared_token';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(new TextEncoder().encode('%PDF-1.7 custom'), { status: 200 }),
    );

    const req = new Request('https://www.rajkumarneupane.com/api/resume', {
      method: 'POST',
      headers: {
        Origin: 'https://www.rajkumarneupane.com',
        'Sec-Fetch-Site': 'same-origin',
        'X-Resume-Request': '1',
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const [calledUrl, calledInit] = fetchSpy.mock.calls[0]!;
    expect(calledUrl).toBe(
      'https://api.github.com/repos/raiz-toff/Portfolio-Cardsandaccessories/contents/resume/Custom.pdf',
    );
    expect((calledInit?.headers as Record<string, string>).Authorization).toBe(
      'Bearer ghp_override_token',
    );
  });

  it('returns 503 in production when no remote credentials are configured', async () => {
    const req = new Request('https://www.rajkumarneupane.com/api/resume', {
      method: 'POST',
      headers: {
        Origin: 'https://www.rajkumarneupane.com',
        'Sec-Fetch-Site': 'same-origin',
        'X-Resume-Request': '1',
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
  });
});
