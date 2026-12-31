import { TORONTO, haversineKm, type GeoPoint } from "./world-mask";

export type CableNode = GeoPoint & {
  id: string;
  /** True for mid-ocean subsea repeaters used to keep Bezier cables hugging the ocean surface. */
  waypoint?: boolean;
};

export type CableHop = {
  from: CableNode;
  to: CableNode;
  km: number;
};

export type PacketRoute = {
  nodes: CableNode[];
  hops: CableHop[];
  /** Visible IXP / Cable Landing Station codes (omits mid-ocean repeaters). */
  visibleNodes: CableNode[];
  totalKm: number;
  /** Realistic one-way fiber latency in glass (~204 km/ms) + IXP switching overhead. */
  estimatedMs: number;
  isLocal: boolean;
};

// Real-world Submarine Cable Landing Stations (CLS), IXPs, and ocean repeaters
const NODES: readonly CableNode[] = [
  // North America
  { id: "YYZ", code: "YYZ", label: "Toronto", lat: TORONTO.lat, lon: TORONTO.lon },
  { id: "YUL", code: "YUL", label: "Montreal", lat: 45.5, lon: -73.57 },
  { id: "YHZ", code: "YHZ", label: "Halifax", lat: 44.65, lon: -63.57 },
  { id: "NYC", code: "NYC", label: "New York", lat: 40.71, lon: -74.01 },
  { id: "MIA", code: "MIA", label: "Miami", lat: 25.76, lon: -80.19 },
  { id: "ORD", code: "ORD", label: "Chicago", lat: 41.88, lon: -87.63 },
  { id: "DFW", code: "DFW", label: "Dallas", lat: 32.78, lon: -96.8 },
  { id: "DEN", code: "DEN", label: "Denver", lat: 39.74, lon: -104.99 },
  { id: "SEA", code: "SEA", label: "Seattle", lat: 47.61, lon: -122.33 },
  { id: "YVR", code: "YVR", label: "Vancouver", lat: 49.28, lon: -123.12 },
  { id: "SFO", code: "SFO", label: "San Francisco", lat: 37.77, lon: -122.42 },
  { id: "LAX", code: "LAX", label: "Los Angeles", lat: 34.05, lon: -118.24 },
  { id: "MEX", code: "MEX", label: "Mexico City", lat: 19.43, lon: -99.13 },

  // Pacific Subsea Repeaters & Oceania (FASTER / Jupiter / Southern Cross / Indigo)
  { id: "NPC", code: "NPC", label: "North Pacific", lat: 45.5, lon: 176.5, waypoint: true },
  { id: "HNL", code: "HNL", label: "Honolulu", lat: 21.31, lon: -157.86 },
  { id: "GUM", code: "GUM", label: "Guam", lat: 13.44, lon: 144.79 },
  { id: "FJI", code: "FJI", label: "Fiji", lat: -18.14, lon: 178.44 },
  { id: "SYD", code: "SYD", label: "Sydney", lat: -33.87, lon: 151.21 },
  { id: "MEL", code: "MEL", label: "Melbourne", lat: -37.81, lon: 144.96 },
  { id: "PER", code: "PER", label: "Perth", lat: -31.95, lon: 115.86 },
  { id: "AKL", code: "AKL", label: "Auckland", lat: -36.85, lon: 174.76 },

  // East & Southeast Asia
  { id: "TYO", code: "TYO", label: "Tokyo", lat: 35.68, lon: 139.69 },
  { id: "KIX", code: "KIX", label: "Kyoto", lat: 35.01, lon: 135.77 },
  { id: "ICN", code: "ICN", label: "Seoul", lat: 37.57, lon: 126.98 },
  { id: "PVG", code: "PVG", label: "Shanghai", lat: 31.23, lon: 121.47 },
  { id: "TPE", code: "TPE", label: "Taipei", lat: 25.03, lon: 121.57 },
  { id: "HKG", code: "HKG", label: "Hong Kong", lat: 22.32, lon: 114.17 },
  { id: "MNL", code: "MNL", label: "Manila", lat: 14.6, lon: 120.98 },
  { id: "BKK", code: "BKK", label: "Bangkok", lat: 13.76, lon: 100.5 },
  { id: "SIN", code: "SIN", label: "Singapore", lat: 1.35, lon: 103.82 },
  { id: "CGK", code: "CGK", label: "Jakarta", lat: -6.21, lon: 106.85 },

  // South Asia, Middle East & Red Sea (SEA-ME-WE / IEX / AAE-1)
  { id: "KTM", code: "KTM", label: "Kathmandu", lat: 27.72, lon: 85.32 },
  { id: "DEL", code: "DEL", label: "Delhi", lat: 28.61, lon: 77.21 },
  { id: "BLR", code: "BLR", label: "Bengaluru", lat: 12.97, lon: 77.59 },
  { id: "BOM", code: "BOM", label: "Mumbai", lat: 19.08, lon: 72.88 },
  { id: "DXB", code: "DXB", label: "Dubai", lat: 25.2, lon: 55.27 },
  { id: "ADN", code: "ADN", label: "Djibouti", lat: 11.8, lon: 43.15 },
  { id: "SUZ", code: "SUZ", label: "Suez", lat: 31.2, lon: 29.92 },

  // Europe, Atlantic, Africa & South America (Amitie / Hibernia / MAREA / 2Africa / EllaLink)
  { id: "MRS", code: "MRS", label: "Marseille", lat: 43.3, lon: 5.37 },
  { id: "ROM", code: "ROM", label: "Rome", lat: 41.9, lon: 12.5 },
  { id: "IST", code: "IST", label: "Istanbul", lat: 41.01, lon: 28.98 },
  { id: "FRA", code: "FRA", label: "Frankfurt", lat: 50.11, lon: 8.68 },
  { id: "AMS", code: "AMS", label: "Amsterdam", lat: 52.37, lon: 4.9 },
  { id: "CDG", code: "CDG", label: "Paris", lat: 48.86, lon: 2.35 },
  { id: "LON", code: "LON", label: "London", lat: 51.51, lon: -0.13 },
  { id: "DUB", code: "DUB", label: "Dublin", lat: 53.35, lon: -6.26 },
  { id: "MAD", code: "MAD", label: "Madrid", lat: 40.42, lon: -3.7 },
  { id: "LIS", code: "LIS", label: "Lisbon", lat: 38.72, lon: -9.14 },
  { id: "PDL", code: "PDL", label: "Azores", lat: 37.74, lon: -25.67, waypoint: true },
  { id: "LOS", code: "LOS", label: "Lagos", lat: 6.45, lon: 3.39 },
  { id: "CPT", code: "CPT", label: "Cape Town", lat: -33.92, lon: 18.42 },
  { id: "NBO", code: "NBO", label: "Mombasa", lat: -4.04, lon: 39.67 },
  { id: "FOR", code: "FOR", label: "Fortaleza", lat: -3.73, lon: -38.52 },
  { id: "GRU", code: "GRU", label: "São Paulo", lat: -23.55, lon: -46.63 },
];

// Undirected submarine cable & Tier-1 terrestrial fiber links
const EDGES: readonly [string, string][] = [
  // North America terrestrial & coastal
  ["YYZ", "YUL"],
  ["YYZ", "NYC"],
  ["YYZ", "ORD"],
  ["YUL", "YHZ"],
  ["YUL", "NYC"],
  ["NYC", "YHZ"],
  ["NYC", "ORD"],
  ["NYC", "MIA"],
  ["ORD", "DEN"],
  ["ORD", "DFW"],
  ["ORD", "SEA"],
  ["ORD", "YVR"],
  ["DFW", "MIA"],
  ["DFW", "DEN"],
  ["DFW", "LAX"],
  ["DFW", "MEX"],
  ["MIA", "MEX"],
  ["DEN", "SEA"],
  ["DEN", "SFO"],
  ["DEN", "LAX"],
  ["SEA", "YVR"],
  ["SEA", "SFO"],
  ["SFO", "LAX"],

  // Transatlantic submarine cables (Hibernia, Grace Hopper, Amitie, MAREA)
  ["YHZ", "DUB"],
  ["YHZ", "LON"],
  ["YHZ", "PDL"],
  ["NYC", "LON"],
  ["NYC", "PDL"],
  ["PDL", "LIS"],
  ["PDL", "FOR"],

  // Europe terrestrial & Mediterranean subsea
  ["DUB", "LON"],
  ["LON", "AMS"],
  ["LON", "CDG"],
  ["LON", "FRA"],
  ["LON", "LIS"],
  ["AMS", "FRA"],
  ["CDG", "FRA"],
  ["CDG", "MRS"],
  ["CDG", "MAD"],
  ["FRA", "MRS"],
  ["FRA", "ROM"],
  ["FRA", "IST"],
  ["MAD", "LIS"],
  ["MAD", "MRS"],
  ["LIS", "MRS"],
  ["MRS", "ROM"],
  ["MRS", "SUZ"],
  ["ROM", "SUZ"],
  ["ROM", "IST"],
  ["IST", "SUZ"],

  // Red Sea, Middle East & South Asia (SEA-ME-WE 4/5/6, IEX, FALCON)
  ["SUZ", "ADN"],
  ["ADN", "DXB"],
  ["ADN", "BOM"],
  ["ADN", "NBO"],
  ["DXB", "BOM"],
  ["BOM", "DEL"],
  ["BOM", "KTM"],
  ["DEL", "KTM"],
  ["BOM", "BLR"],
  ["BOM", "SIN"],
  ["BLR", "SIN"],

  // Africa & South America subsea (2Africa, Equiano, Monet, Firmina)
  ["LIS", "LOS"],
  ["LOS", "CPT"],
  ["CPT", "NBO"],
  ["FOR", "GRU"],
  ["FOR", "MIA"],

  // East & Southeast Asia subsea (SJC, APG, Apricot)
  ["SIN", "CGK"],
  ["SIN", "BKK"],
  ["SIN", "HKG"],
  ["SIN", "MNL"],
  ["SIN", "PER"],
  ["CGK", "PER"],
  ["BKK", "HKG"],
  ["HKG", "MNL"],
  ["HKG", "TPE"],
  ["HKG", "PVG"],
  ["HKG", "GUM"],
  ["MNL", "TPE"],
  ["MNL", "GUM"],
  ["TPE", "PVG"],
  ["TPE", "ICN"],
  ["TPE", "KIX"],
  ["TPE", "TYO"],
  ["PVG", "ICN"],
  ["ICN", "KIX"],
  ["ICN", "TYO"],
  ["KIX", "TYO"],

  // Transpacific submarine cables (FASTER, Jupiter, Southern Cross, Indigo)
  ["TYO", "NPC"],
  ["NPC", "SEA"],
  ["NPC", "SFO"],
  ["TYO", "GUM"],
  ["GUM", "HNL"],
  ["GUM", "SYD"],
  ["HNL", "SFO"],
  ["HNL", "LAX"],
  ["HNL", "FJI"],
  ["FJI", "SYD"],
  ["FJI", "AKL"],
  ["SYD", "AKL"],
  ["SYD", "MEL"],
  ["SYD", "PER"],
  ["MEL", "PER"],
];

const NODE_MAP = new Map<string, CableNode>(NODES.map((n) => [n.id, n]));

const ADJACENCY = new Map<string, { to: string; weight: number }[]>();
for (const n of NODES) {
  ADJACENCY.set(n.id, []);
}
for (const [aId, bId] of EDGES) {
  const a = NODE_MAP.get(aId);
  const b = NODE_MAP.get(bId);
  if (!a || !b) continue;
  const dist = haversineKm(a, b);
  ADJACENCY.get(aId)!.push({ to: bId, weight: dist });
  ADJACENCY.get(bId)!.push({ to: aId, weight: dist });
}

/**
 * Computes the Dijkstra shortest submarine/terrestrial fiber route from any GeoPoint
 * on Earth to Toronto (`YYZ`).
 */
export function findSubseaRoute(origin: GeoPoint): PacketRoute {
  const distToToronto = haversineKm(origin, TORONTO);
  const yyz = NODE_MAP.get("YYZ")!;

  if (distToToronto < 60) {
    const localStart: CableNode = {
      id: "LOCAL",
      code: "LOC",
      label: origin.label || "Toronto",
      lat: origin.lat,
      lon: origin.lon,
    };
    return {
      nodes: [localStart, yyz],
      hops: [{ from: localStart, to: yyz, km: Math.max(1, distToToronto) }],
      visibleNodes: [yyz],
      totalKm: distToToronto,
      estimatedMs: 2,
      isLocal: true,
    };
  }

  // Find closest existing CLS/IXP nodes to the visitor's origin
  const ranked = NODES.map((node) => ({
    node,
    km: haversineKm(origin, node),
  })).sort((a, b) => a.km - b.km);

  const nearest = ranked[0]!;
  const attachDirect = nearest.km <= 140;

  // Build transient graph including virtual first-mile uplink if origin isn't already a node
  const startId = attachDirect ? nearest.node.id : "__ORIGIN__";
  const startNode: CableNode = attachDirect
    ? {
        ...nearest.node,
        label: origin.label || nearest.node.label,
      }
    : {
        id: "__ORIGIN__",
        code: (origin.code && origin.code !== "AIR"
          ? origin.code
          : origin.label.slice(0, 3) || "SRC"
        ).toUpperCase(),
        label: origin.label || "Origin",
        lat: origin.lat,
        lon: origin.lon,
      };

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const unvisited = new Set<string>();

  for (const n of NODES) {
    dist.set(n.id, Number.POSITIVE_INFINITY);
    unvisited.add(n.id);
  }
  if (!attachDirect) {
    dist.set(startId, 0);
    unvisited.add(startId);
  } else {
    dist.set(startId, 0);
  }

  const virtualNeighbors = !attachDirect
    ? ranked
        .filter((r) => !r.node.waypoint && r.node.id !== "YYZ")
        .slice(0, 2)
        .map((r) => ({ to: r.node.id, weight: r.km }))
    : [];

  while (unvisited.size > 0) {
    let u: string | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const candidate of unvisited) {
      const d = dist.get(candidate) ?? Number.POSITIVE_INFINITY;
      if (d < best) {
        best = d;
        u = candidate;
      }
    }
    if (!u || best === Number.POSITIVE_INFINITY) break;
    unvisited.delete(u);
    if (u === "YYZ") break;

    const neighbors =
      u === "__ORIGIN__" ? virtualNeighbors : (ADJACENCY.get(u) ?? []);
    for (const edge of neighbors) {
      if (!unvisited.has(edge.to)) continue;
      const alt = best + edge.weight;
      if (alt < (dist.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  // Reconstruct path from startId -> YYZ
  const idChain: string[] = [];
  let cur: string | undefined = "YYZ";
  while (cur) {
    idChain.unshift(cur);
    if (cur === startId) break;
    cur = prev.get(cur);
  }

  const nodes: CableNode[] = idChain.map((id, idx) => {
    if (idx === 0) return startNode;
    return NODE_MAP.get(id) ?? yyz;
  });

  if (nodes.length < 2) {
    nodes.unshift(startNode);
  }

  const hops: CableHop[] = [];
  let totalKm = 0;
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i]!;
    const b = nodes[i + 1]!;
    const km = haversineKm(a, b);
    hops.push({ from: a, to: b, km });
    totalKm += km;
  }

  const visibleNodes = nodes.filter(
    (n, idx) => idx === 0 || idx === nodes.length - 1 || !n.waypoint
  );

  // Speed of light in silica fiber ~204 km/ms + ~1.5 ms per IXP hop
  const estimatedMs = Math.max(
    4,
    Math.round(totalKm / 204 + visibleNodes.length * 1.6)
  );

  return {
    nodes,
    hops,
    visibleNodes,
    totalKm,
    estimatedMs,
    isLocal: false,
  };
}

/**
 * Spherical interpolation between two GeoPoints along a great-circle segment.
 * Safe across the ±180° International Date Line.
 */
export function interpolateGeoPoint(
  a: GeoPoint,
  b: GeoPoint,
  t: number
): { lat: number; lon: number } {
  const deg = Math.PI / 180;
  const aLat = a.lat * deg;
  const aLon = a.lon * deg;
  const bLat = b.lat * deg;
  const bLon = b.lon * deg;

  const ax = Math.cos(aLat) * Math.sin(aLon);
  const ay = Math.sin(aLat);
  const az = Math.cos(aLat) * Math.cos(aLon);

  const bx = Math.cos(bLat) * Math.sin(bLon);
  const by = Math.sin(bLat);
  const bz = Math.cos(bLat) * Math.cos(bLon);

  const x = ax * (1 - t) + bx * t;
  const y = ay * (1 - t) + by * t;
  const z = az * (1 - t) + bz * t;
  const len = Math.hypot(x, y, z) || 1;

  return {
    lat: Math.asin(Math.max(-1, Math.min(1, y / len))) / deg,
    lon: Math.atan2(x / len, z / len) / deg,
  };
}
