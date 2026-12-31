import { unstable_cache } from "next/cache";
import type { PhotoGeo } from "./types";

/**
 * Instant zero-network lookup for common places in Raj's photography archives
 * (Nepal & Ontario), with cached OpenStreetMap Nominatim fallback for any other
 * place written after `|` in a Google Drive photo or folder Description.
 */
const KNOWN_PLACES: Record<string, { lat: number; lng: number }> = {
  kathmandu: { lat: 27.7172, lng: 85.324 },
  "kathmandu valley": { lat: 27.7008, lng: 85.3333 },
  "kathmandu, nepal": { lat: 27.7172, lng: 85.324 },
  "kathmandu valley, nepal": { lat: 27.7008, lng: 85.3333 },
  patan: { lat: 27.6727, lng: 85.3253 },
  "patan, nepal": { lat: 27.6727, lng: 85.3253 },
  "patan durbar square": { lat: 27.6727, lng: 85.3253 },
  lalitpur: { lat: 27.6588, lng: 85.3247 },
  bhaktapur: { lat: 27.671, lng: 85.4298 },
  "bhaktapur, nepal": { lat: 27.671, lng: 85.4298 },
  "bhaktapur durbar square": { lat: 27.6722, lng: 85.428 },
  swoyambhu: { lat: 27.7149, lng: 85.2903 },
  swayambhunath: { lat: 27.7149, lng: 85.2903 },
  "swoyambhu, nepal": { lat: 27.7149, lng: 85.2903 },
  boudhanath: { lat: 27.7215, lng: 85.362 },
  dhulikhel: { lat: 27.6253, lng: 85.5428 },
  "dhulikhel, nepal": { lat: 27.6253, lng: 85.5428 },
  nagarkot: { lat: 27.7174, lng: 85.5208 },
  jaharsinghpauwa: { lat: 27.7689, lng: 85.4892 },
  "jaharsinghpauwa, nepal": { lat: 27.7689, lng: 85.4892 },
  "tribhuvan university": { lat: 27.6818, lng: 85.2885 },
  pokhara: { lat: 28.2096, lng: 83.9856 },
  "pokhara, nepal": { lat: 28.2096, lng: 83.9856 },
  nepal: { lat: 27.7172, lng: 85.324 },
  toronto: { lat: 43.6532, lng: -79.3832 },
  "toronto, on": { lat: 43.6532, lng: -79.3832 },
  "toronto, ontario": { lat: 43.6532, lng: -79.3832 },
  "downtown toronto": { lat: 43.6511, lng: -79.3832 },
  brampton: { lat: 43.7315, lng: -79.7624 },
  "brampton, on": { lat: 43.7315, lng: -79.7624 },
  "brampton, ontario": { lat: 43.7315, lng: -79.7624 },
  mississauga: { lat: 43.589, lng: -79.6441 },
  scarborough: { lat: 43.7764, lng: -79.2318 },
  "north bay": { lat: 46.3091, lng: -79.4608 },
  "niagara falls": { lat: 43.0896, lng: -79.0849 },
  ontario: { lat: 44.0, lng: -79.5 },
};

export function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function parseDmsPair(raw: string): { cleanLocation?: string; geo: PhotoGeo } | null {
  const dmsRe =
    /^(.*?)(?:@|\s|^)(\d{1,2})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]?\s*([NSns])[\s,]+(\d{1,3})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]?\s*([EWew])\s*$/;
  const m = raw.match(dmsRe);
  if (!m) return null;

  const latDeg = Number(m[2]) + Number(m[3]) / 60 + Number(m[4]) / 3600;
  const lngDeg = Number(m[6]) + Number(m[7]) / 60 + Number(m[8]) / 3600;
  const lat = /s/i.test(m[5]) ? -latDeg : latDeg;
  const lng = /w/i.test(m[9]) ? -lngDeg : lngDeg;
  if (!isValidLatLng(lat, lng)) return null;

  const cleanLocation = m[1]?.replace(/[@|,]+$/, "").trim() || undefined;
  return {
    cleanLocation,
    geo: { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) },
  };
}

/**
 * Parses explicit coordinates such as `"27.6727, 85.3253"`, `"Patan @ 27.6727, 85.3253"`,
 * or Google Maps DMS strings like `43°37'21.1"N 79°28'44.9"W`.
 */
export function parseInlineCoordinates(
  raw: string,
): { cleanLocation?: string; geo: PhotoGeo } | null {
  const dms = parseDmsPair(raw);
  if (dms) return dms;
  const atMatch = raw.match(
    /^(.*?)(?:@|\()\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?$/,
  );
  if (atMatch) {
    const lat = Number(atMatch[2]);
    const lng = Number(atMatch[3]);
    if (isValidLatLng(lat, lng)) {
      const cleanLocation = atMatch[1]?.trim() || undefined;
      return { cleanLocation, geo: { lat, lng } };
    }
  }

  const bareMatch = raw.match(
    /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/,
  );
  if (bareMatch) {
    const lat = Number(bareMatch[1]);
    const lng = Number(bareMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { geo: { lat, lng } };
    }
  }

  return null;
}

const geocodeViaNominatim = unstable_cache(
  async (query: string): Promise<{ lat: number; lng: number } | null> => {
    try {
      const params = new URLSearchParams({
        q: query,
        format: "jsonv2",
        limit: "1",
      });
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "rajkumarneupane-portfolio-gallery/1.0",
          },
        },
      );
      if (!res.ok) return null;
      const results = (await res.json()) as { lat?: string; lon?: string }[];
      const hit = results[0];
      if (!hit?.lat || !hit?.lon) return null;
      const lat = Number(hit.lat);
      const lng = Number(hit.lon);
      return isValidLatLng(lat, lng) ? { lat, lng } : null;
    } catch {
      return null;
    }
  },
  ["gallery-place-geocode-v1"],
  { revalidate: 60 * 60 * 24 * 30 },
);

export async function resolvePlaceCoordinates(
  place: string | undefined,
): Promise<PhotoGeo | undefined> {
  const cleaned = place?.trim();
  if (!cleaned) return undefined;

  const key = cleaned.toLowerCase();
  const known = KNOWN_PLACES[key];
  if (known) {
    return { lat: known.lat, lng: known.lng, approximate: true };
  }

  const remote = await geocodeViaNominatim(cleaned);
  if (remote) {
    return { lat: remote.lat, lng: remote.lng, approximate: true };
  }

  return undefined;
}
