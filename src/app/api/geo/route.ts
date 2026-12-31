/**
 * GET /api/geo — returns coarse city-level coordinates from CDN edge headers.
 *
 * On Vercel (and Cloudflare), the CDN attaches city/country/lat/lon headers
 * automatically. We never read, log, or return the visitor's IP address, and
 * fall back cleanly on localhost so the client can use Intl timezone instead.
 */
export async function GET(request: Request): Promise<Response> {
  const h = request.headers;

  const rawCity =
    h.get("x-vercel-ip-city") ?? h.get("cf-ipcity") ?? "";
  const country =
    h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "";
  const rawLat =
    h.get("x-vercel-ip-latitude") ?? h.get("cf-iplatitude") ?? "";
  const rawLon =
    h.get("x-vercel-ip-longitude") ?? h.get("cf-iplongitude") ?? "";

  let city = "";
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity).trim();
    } catch {
      city = rawCity.trim();
    }
  }

  const lat = Number.parseFloat(rawLat);
  const lon = Number.parseFloat(rawLon);

  if (!city || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return Response.json(
      { detected: false },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return Response.json(
    {
      detected: true,
      city,
      country: country.trim(),
      lat,
      lon,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
