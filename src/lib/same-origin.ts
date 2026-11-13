/**
 * Whether a request came from this site's own script: same-origin, and
 * carrying a marker header that link-following scrapers do not send.
 *
 * @param request - Incoming request.
 * @param header - Name of the marker header; its value must be `1`.
 * @returns `true` for a same-origin request with the marker header.
 */
export function isFromOwnPage(request: Request, header: string): boolean {
  if (request.headers.get(header) !== '1') return false;

  const site = request.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';

  // Older browsers without Fetch Metadata: compare Origin with Host.
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
