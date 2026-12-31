/**
 * Geographic lookup table and timezone-based origin inference for the `/contact`
 * globe postcard (`CobePostcard` + `subsea-graph.ts`).
 */

export type GeoPoint = {
  label: string;
  code: string;
  lat: number;
  lon: number;
};

export const TORONTO: GeoPoint = {
  label: "Toronto",
  code: "YYZ",
  lat: 43.65,
  lon: -79.38,
};

const KNOWN_ORIGINS: readonly { match: string; point: GeoPoint }[] = [
  { match: "kathmandu", point: { label: "Kathmandu", code: "KTM", lat: 27.72, lon: 85.32 } },
  { match: "nepal", point: { label: "Kathmandu", code: "KTM", lat: 27.72, lon: 85.32 } },
  { match: "kyoto", point: { label: "Kyoto", code: "KIX", lat: 35.01, lon: 135.77 } },
  { match: "tokyo", point: { label: "Tokyo", code: "HND", lat: 35.68, lon: 139.69 } },
  { match: "japan", point: { label: "Tokyo", code: "HND", lat: 35.68, lon: 139.69 } },
  { match: "lisbon", point: { label: "Lisbon", code: "LIS", lat: 38.72, lon: -9.14 } },
  { match: "london", point: { label: "London", code: "LHR", lat: 51.51, lon: -0.13 } },
  { match: "berlin", point: { label: "Berlin", code: "BER", lat: 52.52, lon: 13.4 } },
  { match: "paris", point: { label: "Paris", code: "CDG", lat: 48.86, lon: 2.35 } },
  { match: "sydney", point: { label: "Sydney", code: "SYD", lat: -33.87, lon: 151.21 } },
  { match: "vancouver", point: { label: "Vancouver", code: "YVR", lat: 49.28, lon: -123.12 } },
  { match: "montreal", point: { label: "Montreal", code: "YUL", lat: 45.5, lon: -73.57 } },
  { match: "new york", point: { label: "New York", code: "JFK", lat: 40.71, lon: -74.01 } },
  { match: "nyc", point: { label: "New York", code: "JFK", lat: 40.71, lon: -74.01 } },
  { match: "san francisco", point: { label: "San Francisco", code: "SFO", lat: 37.77, lon: -122.42 } },
  { match: "sf", point: { label: "San Francisco", code: "SFO", lat: 37.77, lon: -122.42 } },
  { match: "singapore", point: { label: "Singapore", code: "SIN", lat: 1.35, lon: 103.82 } },
  { match: "delhi", point: { label: "Delhi", code: "DEL", lat: 28.61, lon: 77.21 } },
  { match: "kolkata", point: { label: "India", code: "CCU", lat: 22.57, lon: 88.36 } },
  { match: "bangalore", point: { label: "Bengaluru", code: "BLR", lat: 12.97, lon: 77.59 } },
  { match: "toronto", point: { label: "Toronto", code: "YYZ", lat: 43.65, lon: -79.38 } },
  { match: "chicago", point: { label: "Chicago", code: "ORD", lat: 41.88, lon: -87.63 } },
  { match: "denver", point: { label: "Denver", code: "DEN", lat: 39.74, lon: -104.99 } },
  { match: "los angeles", point: { label: "Los Angeles", code: "LAX", lat: 34.05, lon: -118.24 } },
  { match: "seattle", point: { label: "Seattle", code: "SEA", lat: 47.61, lon: -122.33 } },
  { match: "sao paulo", point: { label: "São Paulo", code: "GRU", lat: -23.55, lon: -46.63 } },
  { match: "dublin", point: { label: "Dublin", code: "DUB", lat: 53.35, lon: -6.26 } },
  { match: "amsterdam", point: { label: "Amsterdam", code: "AMS", lat: 52.37, lon: 4.9 } },
  { match: "zurich", point: { label: "Zurich", code: "ZRH", lat: 47.37, lon: 8.54 } },
  { match: "madrid", point: { label: "Madrid", code: "MAD", lat: 40.42, lon: -3.7 } },
  { match: "rome", point: { label: "Rome", code: "FCO", lat: 41.9, lon: 12.5 } },
  { match: "warsaw", point: { label: "Warsaw", code: "WAW", lat: 52.23, lon: 21.01 } },
  { match: "istanbul", point: { label: "Istanbul", code: "IST", lat: 41.01, lon: 28.98 } },
  { match: "dubai", point: { label: "Dubai", code: "DXB", lat: 25.2, lon: 55.27 } },
  { match: "seoul", point: { label: "Seoul", code: "ICN", lat: 37.57, lon: 126.98 } },
  { match: "hong kong", point: { label: "Hong Kong", code: "HKG", lat: 22.32, lon: 114.17 } },
  { match: "taipei", point: { label: "Taipei", code: "TPE", lat: 25.03, lon: 121.57 } },
  { match: "bangkok", point: { label: "Bangkok", code: "BKK", lat: 13.76, lon: 100.5 } },
  { match: "jakarta", point: { label: "Jakarta", code: "CGK", lat: -6.21, lon: 106.85 } },
  { match: "manila", point: { label: "Manila", code: "MNL", lat: 14.6, lon: 120.98 } },
  { match: "melbourne", point: { label: "Melbourne", code: "MEL", lat: -37.81, lon: 144.96 } },
  { match: "auckland", point: { label: "Auckland", code: "AKL", lat: -36.85, lon: 174.76 } },
];

const TIMEZONE_FALLBACKS: Record<string, GeoPoint> = {
  "America/Toronto": TORONTO,
  "America/New_York": { label: "New York", code: "JFK", lat: 40.71, lon: -74.01 },
  "America/Montreal": { label: "Montreal", code: "YUL", lat: 45.5, lon: -73.57 },
  "America/Halifax": { label: "Halifax", code: "YHZ", lat: 44.65, lon: -63.57 },
  "America/Chicago": { label: "Chicago", code: "ORD", lat: 41.88, lon: -87.63 },
  "America/Winnipeg": { label: "Winnipeg", code: "YWG", lat: 49.9, lon: -97.14 },
  "America/Denver": { label: "Denver", code: "DEN", lat: 39.74, lon: -104.99 },
  "America/Edmonton": { label: "Edmonton", code: "YEG", lat: 53.54, lon: -113.49 },
  "America/Vancouver": { label: "Vancouver", code: "YVR", lat: 49.28, lon: -123.12 },
  "America/Los_Angeles": { label: "Los Angeles", code: "LAX", lat: 34.05, lon: -118.24 },
  "America/Mexico_City": { label: "Mexico City", code: "MEX", lat: 19.43, lon: -99.13 },
  "America/Sao_Paulo": { label: "São Paulo", code: "GRU", lat: -23.55, lon: -46.63 },
  "Europe/London": { label: "London", code: "LHR", lat: 51.51, lon: -0.13 },
  "Europe/Dublin": { label: "Dublin", code: "DUB", lat: 53.35, lon: -6.26 },
  "Europe/Lisbon": { label: "Lisbon", code: "LIS", lat: 38.72, lon: -9.14 },
  "Europe/Paris": { label: "Paris", code: "CDG", lat: 48.86, lon: 2.35 },
  "Europe/Berlin": { label: "Berlin", code: "BER", lat: 52.52, lon: 13.4 },
  "Europe/Amsterdam": { label: "Amsterdam", code: "AMS", lat: 52.37, lon: 4.9 },
  "Europe/Zurich": { label: "Zurich", code: "ZRH", lat: 47.37, lon: 8.54 },
  "Europe/Madrid": { label: "Madrid", code: "MAD", lat: 40.42, lon: -3.7 },
  "Europe/Rome": { label: "Rome", code: "FCO", lat: 41.9, lon: 12.5 },
  "Europe/Warsaw": { label: "Warsaw", code: "WAW", lat: 52.23, lon: 21.01 },
  "Europe/Istanbul": { label: "Istanbul", code: "IST", lat: 41.01, lon: 28.98 },
  "Asia/Kathmandu": { label: "Kathmandu", code: "KTM", lat: 27.72, lon: 85.32 },
  "Asia/Katmandu": { label: "Kathmandu", code: "KTM", lat: 27.72, lon: 85.32 },
  "Asia/Kolkata": { label: "India", code: "DEL", lat: 28.61, lon: 77.21 },
  "Asia/Calcutta": { label: "India", code: "DEL", lat: 28.61, lon: 77.21 },
  "Asia/Dubai": { label: "Dubai", code: "DXB", lat: 25.2, lon: 55.27 },
  "Asia/Singapore": { label: "Singapore", code: "SIN", lat: 1.35, lon: 103.82 },
  "Asia/Bangkok": { label: "Bangkok", code: "BKK", lat: 13.76, lon: 100.5 },
  "Asia/Jakarta": { label: "Jakarta", code: "CGK", lat: -6.21, lon: 106.85 },
  "Asia/Manila": { label: "Manila", code: "MNL", lat: 14.6, lon: 120.98 },
  "Asia/Hong_Kong": { label: "Hong Kong", code: "HKG", lat: 22.32, lon: 114.17 },
  "Asia/Taipei": { label: "Taipei", code: "TPE", lat: 25.03, lon: 121.57 },
  "Asia/Shanghai": { label: "Shanghai", code: "PVG", lat: 31.23, lon: 121.47 },
  "Asia/Seoul": { label: "Seoul", code: "ICN", lat: 37.57, lon: 126.98 },
  "Asia/Tokyo": { label: "Tokyo", code: "HND", lat: 35.68, lon: 139.69 },
  "Australia/Sydney": { label: "Sydney", code: "SYD", lat: -33.87, lon: 151.21 },
  "Australia/Melbourne": { label: "Melbourne", code: "MEL", lat: -37.81, lon: 144.96 },
  "Pacific/Auckland": { label: "Auckland", code: "AKL", lat: -36.85, lon: 174.76 },
};

/**
 * Guesses the visitor's approximate city locally from their browser's IANA timezone
 * (zero network request, zero permission prompt). Used immediately and refined if
 * Vercel edge geo headers are available via `/api/geo`.
 */
export function guessOriginFromTimezone(): GeoPoint | null {
  if (typeof Intl === "undefined") return null;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return null;
    if (TIMEZONE_FALLBACKS[tz]) return TIMEZONE_FALLBACKS[tz]!;
    const cityPart = tz.split("/").pop()?.replace(/_/g, " ") ?? "";
    if (cityPart) {
      const matched = KNOWN_ORIGINS.find((k) =>
        cityPart.toLowerCase().includes(k.match)
      );
      if (matched) return matched.point;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves a free-text sender field (e.g. "Mia · Lisbon") to an origin coordinate,
 * falling back to an Atlantic/European launch point for a clean orbital arc into Toronto.
 */
export function resolveOrigin(fromText: string): GeoPoint {
  const lower = fromText.toLowerCase();
  for (const item of KNOWN_ORIGINS) {
    if (lower.includes(item.match)) return item.point;
  }
  return { label: fromText.trim() || "Airmail", code: "AIR", lat: 36.0, lon: 18.0 };
}

/** Great-circle distance in kilometers between two coordinates. */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad;
  const dLon = (b.lon - a.lon) * toRad;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const h =
    s1 * s1 +
    Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * s2 * s2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
