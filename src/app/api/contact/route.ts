import { isFromOwnPage } from '@/lib/same-origin';

/**
 * POST /api/contact — returns the contact email to the site's own Email button.
 *
 * The address is not in the repo, the HTML or the JavaScript bundle: it lives
 * in the `CONTACT_EMAIL` environment variable and is sent only to a
 * same-origin request carrying `X-Contact-Request: 1` (set by
 * `getContactEmail()` after a click), which scrapers do not send.
 *
 * @returns 200 `{ email }`; 403 for cross-site or header-less requests;
 *   503 when `CONTACT_EMAIL` is not configured.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request, 'x-contact-request')) {
    return new Response('Forbidden', { status: 403 });
  }

  const email = process.env.CONTACT_EMAIL?.trim();
  if (!email) {
    return new Response('Contact unavailable', { status: 503 });
  }

  return Response.json(
    { email },
    { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' } },
  );
}
