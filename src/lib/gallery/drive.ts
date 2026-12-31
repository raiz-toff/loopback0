import { createHmac, createSign } from "node:crypto";
import { unstable_cache } from "next/cache";
import {
  isValidLatLng,
  parseInlineCoordinates,
  resolvePlaceCoordinates,
} from "./geocode";
import { LOCAL_GALLERY_SEED } from "./seed";
import type {
  GalleryCatalog,
  GalleryPhoto,
  PhotoExif,
  PhotoGeo,
} from "./types";

export const GALLERY_CACHE_TAG = "gallery";
const DRIVE_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_READONLY_SCOPE = "https://www.googleapis.com/auth/drive.readonly";

type DriveLocationMetadata = {
  latitude?: number;
  longitude?: number;
  altitude?: number;
};

type DriveImageMetadata = {
  width?: number;
  height?: number;
  rotation?: number;
  time?: string;
  cameraMake?: string;
  cameraModel?: string;
  exposureTime?: number;
  aperture?: number;
  focalLength?: number;
  isoSpeed?: number;
  lens?: string;
  location?: DriveLocationMetadata;
};

type DriveFileItem = {
  id: string;
  name: string;
  description?: string;
  mimeType: string;
  createdTime?: string;
  parents?: string[];
  thumbnailLink?: string;
  imageMediaMetadata?: DriveImageMetadata;
};

type DriveListResponse = {
  nextPageToken?: string;
  files?: DriveFileItem[];
};

export type DriveAuth =
  | { kind: "bearer"; accessToken: string }
  | { kind: "apiKey"; apiKey: string };

type InternalDriveCatalog = {
  catalog: GalleryCatalog;
  /** Maps opaque public token (`p_...`) -> real Google Drive file ID (server-only). */
  idMap: Record<string, string>;
};

let cachedServiceAccountToken: { token: string; expiresAtMs: number } | null =
  null;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function readServiceAccountCredentials(): {
  clientEmail: string;
  privateKey: string;
} | null {
  const rawJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{")
        ? rawJson
        : Buffer.from(rawJson, "base64").toString("utf8");
      const parsed = JSON.parse(decoded) as {
        client_email?: string;
        private_key?: string;
      };
      if (parsed.client_email && parsed.private_key) {
        return {
          clientEmail: parsed.client_email.trim(),
          privateKey: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      // Fall through to split env vars
    }
  }

  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();
  if (clientEmail && privateKey) {
    return {
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    };
  }

  return null;
}

async function getServiceAccountAccessToken(
  clientEmail: string,
  privateKey: string,
): Promise<string> {
  const nowMs = Date.now();
  if (
    cachedServiceAccountToken &&
    cachedServiceAccountToken.expiresAtMs - nowMs > 60_000
  ) {
    return cachedServiceAccountToken.token;
  }

  const iat = Math.floor(nowMs / 1000);
  const exp = iat + 3600;
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: DRIVE_READONLY_SCOPE,
      aud: "https://oauth2.googleapis.com/token",
      iat,
      exp,
    }),
  );

  const unsigned = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Google Service Account token exchange failed (${res.status})`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) {
    throw new Error("Google Service Account response missing access_token");
  }

  cachedServiceAccountToken = {
    token: data.access_token,
    expiresAtMs: nowMs + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

/**
 * Extracts a clean Google Drive folder ID whether the user pasted a bare ID
 * (`1AbCdEf...`) or a full `https://drive.google.com/drive/folders/1AbCdEf` URL.
 */
export function parseDriveFolderId(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/YOUR_FOLDER_ID|PASTE_/i.test(trimmed)) return null;

  const folderMatch = trimmed.match(/\/folders\/([A-Za-z0-9_-]{10,80})/);
  if (folderMatch) return folderMatch[1];

  const idParamMatch = trimmed.match(/[?&]id=([A-Za-z0-9_-]{10,80})/);
  if (idParamMatch) return idParamMatch[1];

  if (/^[A-Za-z0-9_-]{10,80}$/.test(trimmed)) return trimmed;
  return null;
}

export function hasConfiguredDriveAuth(): boolean {
  if (readServiceAccountCredentials()) return true;
  if (
    process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim() &&
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim()
  ) {
    return true;
  }
  return Boolean(process.env.GOOGLE_DRIVE_API_KEY?.trim());
}

/**
 * Resolves Google Drive API credentials in privacy-first order:
 * 1. Google Cloud Service Account (`GOOGLE_SERVICE_ACCOUNT_JSON` or `EMAIL` + `PRIVATE_KEY`) — keeps folder 100% Restricted/private.
 * 2. Private-folder OAuth refresh token (`GOOGLE_DRIVE_CLIENT_ID` + `SECRET` + `REFRESH_TOKEN`).
 * 3. API key fallback (`GOOGLE_DRIVE_API_KEY`).
 */
export async function resolveDriveAuth(): Promise<DriveAuth | null> {
  const sa = readServiceAccountCredentials();
  if (sa) {
    const accessToken = await getServiceAccountAccessToken(
      sa.clientEmail,
      sa.privateKey,
    );
    return { kind: "bearer", accessToken };
  }

  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim();

  if (clientId && clientSecret && refreshToken) {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Google OAuth refresh failed (${res.status})`);
    }
    const json = (await res.json()) as { access_token?: string };
    if (json.access_token) {
      return { kind: "bearer", accessToken: json.access_token };
    }
  }

  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  if (apiKey) {
    return { kind: "apiKey", apiKey };
  }

  return null;
}

/**
 * Hashes a Google Drive file ID into an opaque public token (`p_<16-hex>`) so
 * raw Google Drive IDs never appear in HTML, RSC payloads, `#frame=` links, or DevTools.
 */
function toOpaquePhotoId(driveFileId: string): string {
  const secret =
    process.env.GALLERY_ID_SALT?.trim() ||
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim() ||
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim() ||
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim() ||
    process.env.GALLERY_DRIVE_FOLDER_ID?.trim() ||
    "rn-gallery-opaque-salt";

  const digest = createHmac("sha256", secret)
    .update(driveFileId)
    .digest("hex")
    .slice(0, 16);
  return `p_${digest}`;
}

async function listDriveQuery(
  q: string,
  fields: string,
  auth: DriveAuth,
): Promise<DriveFileItem[]> {
  const out: DriveFileItem[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 10; page++) {
    const params = new URLSearchParams({
      q,
      fields: `nextPageToken,files(${fields})`,
      pageSize: "200",
      orderBy: "createdTime desc,name",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
    });
    if (pageToken) params.set("pageToken", pageToken);
    if (auth.kind === "apiKey") params.set("key", auth.apiKey);

    const headers: Record<string, string> = { Accept: "application/json" };
    if (auth.kind === "bearer") {
      headers.Authorization = `Bearer ${auth.accessToken}`;
    }

    const res = await fetch(`${DRIVE_API}?${params.toString()}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Google Drive list failed (${res.status})`);
    }

    const data = (await res.json()) as DriveListResponse;
    if (data.files?.length) out.push(...data.files);
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return out;
}

function slugifyCategory(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "frames"
  );
}

function humanLabelFromFilename(filename: string): string | undefined {
  const stem = filename.replace(/\.[^.]+$/, "").trim();
  if (!stem) return undefined;
  if (/^\d+$/.test(stem)) return undefined;
  if (
    /^(?:DSC_?|DSCF|IMG_?|PXL_?|DJI_?|GOPR|MVI_?|_?MG_?|Screenshot_?|photo_?|image_?)[0-9_-]+$/i.test(
      stem,
    )
  ) {
    return undefined;
  }
  if (/^\d{8}[_-]\d{4,6}/.test(stem)) return undefined;
  return stem.replace(/[_-]+/g, " ").trim();
}

function parseDescription(raw?: string): {
  caption?: string;
  location?: string;
  inlineGeo?: PhotoGeo;
  noGps: boolean;
} {
  if (!raw?.trim()) return { noGps: false };
  const noGps = /(?:^|\s)#nogps(?:\s|$)/i.test(raw);
  const cleaned = raw.replace(/(?:^|\s)#nogps(?:\s|$)/gi, " ").trim();
  if (!cleaned) return { noGps };

  const pipeIdx = cleaned.lastIndexOf("|");
  if (pipeIdx >= 0) {
    const caption = cleaned.slice(0, pipeIdx).trim() || undefined;
    const rawLoc = cleaned.slice(pipeIdx + 1).trim();
    if (!rawLoc) return { caption, noGps };

    const parsedCoords = parseInlineCoordinates(rawLoc);
    if (parsedCoords) {
      return {
        caption,
        location: parsedCoords.cleanLocation,
        inlineGeo: parsedCoords.geo,
        noGps,
      };
    }
    return { caption, location: rawLoc, noGps };
  }

  return { caption: cleaned, noGps };
}

function extractExifGeo(loc?: DriveLocationMetadata): PhotoGeo | undefined {
  if (!loc || loc.latitude === undefined || loc.longitude === undefined) {
    return undefined;
  }
  if (!isValidLatLng(loc.latitude, loc.longitude)) return undefined;
  const altitude =
    loc.altitude !== undefined && Number.isFinite(loc.altitude)
      ? Math.round(loc.altitude)
      : undefined;
  return {
    lat: Number(loc.latitude.toFixed(6)),
    lng: Number(loc.longitude.toFixed(6)),
    altitude,
  };
}

function formatShutter(exposureTime?: number): string | undefined {
  if (!exposureTime || exposureTime <= 0) return undefined;
  if (exposureTime >= 1) {
    return `${Number(exposureTime.toFixed(1))}s`;
  }
  const denom = Math.round(1 / exposureTime);
  return denom > 0 ? `1/${denom}s` : undefined;
}

function formatExifDate(
  exifTime?: string,
  createdTime?: string,
): string | undefined {
  let iso = exifTime?.trim();
  if (iso && /^\d{4}:\d{2}:\d{2}/.test(iso)) {
    iso = iso.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3").replace(" ", "T");
  }
  const candidate = iso || createdTime;
  if (!candidate) return undefined;
  const parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toLocaleDateString("en-CA", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatCamera(make?: string, model?: string): string | undefined {
  const cleanMake = make?.trim();
  const cleanModel = model?.trim();
  if (cleanMake && cleanModel) {
    if (cleanModel.toLowerCase().startsWith(cleanMake.toLowerCase())) {
      return cleanModel;
    }
    return `${cleanMake} ${cleanModel}`;
  }
  return cleanModel || cleanMake || undefined;
}

function extractExif(meta?: DriveImageMetadata): PhotoExif | undefined {
  if (!meta) return undefined;
  const camera = formatCamera(meta.cameraMake, meta.cameraModel);
  const lens = meta.lens?.trim() || undefined;
  const focalLength =
    meta.focalLength && meta.focalLength > 0
      ? `${Math.round(meta.focalLength)}mm`
      : undefined;
  const aperture =
    meta.aperture && meta.aperture > 0
      ? `f/${Number(meta.aperture.toFixed(1))}`
      : undefined;
  const shutter = formatShutter(meta.exposureTime);
  const iso =
    meta.isoSpeed && meta.isoSpeed > 0 ? `ISO ${meta.isoSpeed}` : undefined;

  if (!camera && !lens && !focalLength && !aperture && !shutter && !iso) {
    return undefined;
  }
  return { camera, lens, focalLength, aperture, shutter, iso };
}

function resolveDimensions(meta?: DriveImageMetadata): {
  width: number;
  height: number;
} {
  const rawW = meta?.width && meta.width > 0 ? meta.width : 1600;
  const rawH = meta?.height && meta.height > 0 ? meta.height : 1200;
  const rot = meta?.rotation ?? 0;
  const swapped = rot === 1 || rot === 3 || rot === 90 || rot === 270;
  return swapped ? { width: rawH, height: rawW } : { width: rawW, height: rawH };
}

async function fetchDriveInternalCatalog(): Promise<InternalDriveCatalog> {
  const rootId = parseDriveFolderId(process.env.GALLERY_DRIVE_FOLDER_ID);
  if (!rootId) return { catalog: LOCAL_GALLERY_SEED, idMap: {} };

  const auth = await resolveDriveAuth();
  if (!auth) return { catalog: LOCAL_GALLERY_SEED, idMap: {} };

  // Never request `owners` or `lastModifyingUser` fields from Google Drive.
  const folders = await listDriveQuery(
    `'${rootId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    "id,name,description",
    auth,
  );

  const folderMap = new Map<
    string,
    { slug: string; label: string; defaultLocation?: string; defaultGeo?: PhotoGeo; noGps?: boolean }
  >();
  folderMap.set(rootId, { slug: "featured", label: "Featured" });

  const sortedFolders = [...folders].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  for (const folder of sortedFolders) {
    const cleanName =
      folder.name.replace(/^\d+[\s._-]+/, "").trim() || folder.name;
    const folderDesc = parseDescription(folder.description);
    const folderLoc = folderDesc.location || folderDesc.caption;
    const folderGeo = folderDesc.noGps
      ? undefined
      : folderDesc.inlineGeo ?? (await resolvePlaceCoordinates(folderLoc));

    folderMap.set(folder.id, {
      slug: slugifyCategory(cleanName),
      label: cleanName,
      defaultLocation: folderLoc,
      defaultGeo: folderGeo,
      noGps: folderDesc.noGps,
    });
  }

  const parentIds = [rootId, ...sortedFolders.map((f) => f.id)];
  const files: DriveFileItem[] = [];
  for (let i = 0; i < parentIds.length; i += 20) {
    const chunk = parentIds.slice(i, i + 20);
    const parentClause = chunk.map((id) => `'${id}' in parents`).join(" or ");
    const batch = await listDriveQuery(
      `(${parentClause}) and mimeType contains 'image/' and trashed = false`,
      "id,name,description,mimeType,createdTime,parents,imageMediaMetadata(width,height,rotation,time,cameraMake,cameraModel,exposureTime,aperture,focalLength,isoSpeed,lens,location)",
      auth,
    );
    files.push(...batch);
  }

  if (files.length === 0) {
    return {
      catalog: {
        photos: [],
        categories: [{ id: "all", label: "All", count: 0 }],
        source: "gdrive",
        updatedAt: new Date().toISOString(),
      },
      idMap: {},
    };
  }

  files.sort((a, b) => {
    const timeA = a.imageMediaMetadata?.time || a.createdTime || "";
    const timeB = b.imageMediaMetadata?.time || b.createdTime || "";
    return timeB.localeCompare(timeA);
  });

  const hasSubfolders = sortedFolders.length > 0;
  const idMap: Record<string, string> = {};

  // Deduplicate place-name geocoding across the whole batch
  const placeCache = new Map<string, PhotoGeo | undefined>();
  const lookupPlace = async (place?: string) => {
    const key = place?.trim().toLowerCase();
    if (!key) return undefined;
    if (placeCache.has(key)) return placeCache.get(key);
    const resolved = await resolvePlaceCoordinates(place);
    placeCache.set(key, resolved);
    return resolved;
  };

  const photos: GalleryPhoto[] = [];
  for (const file of files) {
    const opaqueId = toOpaquePhotoId(file.id);
    idMap[opaqueId] = file.id;

    const parentId = file.parents?.find((p) => folderMap.has(p)) ?? rootId;
    const cat = folderMap.get(parentId) ?? { slug: "frames", label: "Frames" };
    const { width, height } = resolveDimensions(file.imageMediaMetadata);
    const {
      caption: descCaption,
      location: descLocation,
      inlineGeo,
      noGps,
    } = parseDescription(file.description);
    const fileLabel = humanLabelFromFilename(file.name);
    // Only show an explicit Google Drive Description as a visible photo note;
    // human filenames still feed `alt` for screen readers without cluttering the grid.
    const caption = descCaption;
    const location = descLocation || cat.defaultLocation;
    const alt =
      descCaption || fileLabel || `${cat.label} photograph by Rajkumar Neupane`;

    let geo: PhotoGeo | undefined;
    if (!noGps && !cat.noGps) {
      geo =
        extractExifGeo(file.imageMediaMetadata?.location) ??
        inlineGeo ??
        (descLocation ? await lookupPlace(descLocation) : undefined) ??
        cat.defaultGeo;
    }

    photos.push({
      id: opaqueId,
      thumbSrc: `/api/gallery/image/${opaqueId}?w=800`,
      fullSrc: `/api/gallery/image/${opaqueId}?w=2048`,
      width,
      height,
      alt,
      caption,
      location,
      date: formatExifDate(file.imageMediaMetadata?.time, file.createdTime),
      category: hasSubfolders ? cat.slug : "all",
      categoryLabel: cat.label,
      exif: extractExif(file.imageMediaMetadata),
      geo,
    });
  }

  // Build category tabs in exact sorted subfolder order (01 Nepal -> 02 Bikes -> ...)
  const orderedCategories = (() => {
    if (!hasSubfolders) {
      return [{ id: "all", label: "All", count: photos.length }];
    }
    const countBySlug = new Map<string, number>();
    for (const p of photos) {
      countBySlug.set(p.category, (countBySlug.get(p.category) ?? 0) + 1);
    }
    const tabs = [{ id: "all", label: "All", count: photos.length }];
    const rootCount = countBySlug.get("featured") ?? 0;
    if (rootCount > 0) {
      tabs.push({ id: "featured", label: "Featured", count: rootCount });
    }
    for (const folder of sortedFolders) {
      const entry = folderMap.get(folder.id);
      if (!entry) continue;
      const c = countBySlug.get(entry.slug) ?? 0;
      if (c > 0) {
        tabs.push({ id: entry.slug, label: entry.label, count: c });
      }
    }
    return tabs;
  })();

  return {
    catalog: {
      photos,
      categories: orderedCategories,
      source: "gdrive",
      updatedAt: new Date().toISOString(),
    },
    idMap,
  };
}

const getCachedDriveInternalCatalog = unstable_cache(
  fetchDriveInternalCatalog,
  ["gallery-gdrive-internal-v6"],
  {
    tags: [GALLERY_CACHE_TAG],
    revalidate: 60,
  },
);

async function loadInternalCatalog(): Promise<InternalDriveCatalog> {
  if (process.env.GALLERY_USE_LOCAL?.trim() === "true") {
    return { catalog: LOCAL_GALLERY_SEED, idMap: {} };
  }

  const rootId = parseDriveFolderId(process.env.GALLERY_DRIVE_FOLDER_ID);
  if (!rootId || !hasConfiguredDriveAuth()) {
    return { catalog: LOCAL_GALLERY_SEED, idMap: {} };
  }

  try {
    return await getCachedDriveInternalCatalog();
  } catch {
    return { catalog: LOCAL_GALLERY_SEED, idMap: {} };
  }
}

/**
 * Loads the public photographer catalog (with opaque `p_...` photo IDs only —
 * raw Google Drive IDs and owner info never leave the server).
 */
export async function loadGalleryCatalog(): Promise<GalleryCatalog> {
  const { catalog } = await loadInternalCatalog();
  return catalog;
}

/**
 * Resolves an opaque `p_<16-hex>` token back to the real Google Drive file ID
 * on the server. Returns `null` if unknown.
 */
export async function resolveDriveFileId(
  opaquePhotoId: string,
): Promise<string | null> {
  if (!/^p_[0-9a-f]{16}$/.test(opaquePhotoId)) return null;
  const { catalog, idMap } = await loadInternalCatalog();
  if (catalog.source !== "gdrive") return null;
  return idMap[opaquePhotoId] ?? null;
}
