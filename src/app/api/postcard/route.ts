import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildPostcardEmailHtml,
  buildPostcardIssueMarkdown,
  resolveReplyLink,
} from "@/lib/postcard-email";
import { validateSketchPayload, type SketchPayload } from "@/lib/postcard-sketch";
import { encodeSketchToken } from "@/lib/postcard-sketch-codec";
import { isFromOwnPage } from "@/lib/same-origin";
import { siteUrl } from "@/lib/shared";
import { buildPostcardSvg, renderPostcardPngBase64 } from "./sketch/route";

const DEFAULT_REPO = "raiz-toff/Portfolio-Cardsandaccessories";
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function normalizeRepoSlug(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
}
const MAX_MESSAGE_LEN = 140;
const MAX_FROM_LEN = 32;
const MAX_ROUTE_LEN = 120;
const MAX_NAME_LEN = 48;
const MAX_REPLY_LEN = 96;

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_MAX_REQUESTS = 3;
const ipBuckets = new Map<string, number[]>();

/** Clear in-memory rate-limit state in unit tests. */
export function __resetPostcardRateLimitForTests(): void {
  ipBuckets.clear();
}

function hashClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const raw = forwarded || realIp || "local";
  return createHash("sha256").update(`postcard:${raw}`).digest("hex").slice(0, 16);
}

function isRateLimited(ipKey: string, now = Date.now()): boolean {
  // Prune stale buckets periodically so the map stays bounded
  if (ipBuckets.size > 500) {
    for (const [key, stamps] of ipBuckets) {
      const active = stamps.filter((t) => now - t < RATE_WINDOW_MS);
      if (active.length === 0) ipBuckets.delete(key);
      else ipBuckets.set(key, active);
    }
  }

  const prev = (ipBuckets.get(ipKey) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ipKey, prev);
    return true;
  }
  prev.push(now);
  ipBuckets.set(ipKey, prev);
  return false;
}

function sanitizeSingleLine(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function safeDecodeHeader(value: string | null): string {
  if (!value) return "";
  try {
    return sanitizeSingleLine(decodeURIComponent(value), 48);
  } catch {
    return sanitizeSingleLine(value, 48);
  }
}

const GITHUB_HEADERS = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "Content-Type": "application/json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "rajkumarneupane-portfolio-postcard",
});

/**
 * Uploads the rendered 2× Retina PNG card & wall JSON directly into `cards/` inside
 * the private inbox repo via the GitHub Contents REST API. Using `.png` (instead of
 * `.svg`) guarantees native rendering inside the GitHub iOS/Android mobile app as
 * well as desktop browsers, while the lossless vector strokes remain in `.json`.
 */
async function tryUploadCardAssets(opts: {
  repo: string;
  token: string;
  receivedAt: string;
  pngBase64: string | null;
  sketch: SketchPayload;
  wallCardPayload: Record<string, unknown>;
}): Promise<string | null> {
  const datePart = opts.receivedAt.slice(0, 10);
  const rand = randomBytes(4).toString("hex");
  const basePath = `cards/${datePart}-${rand}`;

  const ext = opts.pngBase64 ? "png" : "svg";
  const contentBase64 =
    opts.pngBase64 ??
    Buffer.from(buildPostcardSvg(opts.sketch).svg, "utf8").toString("base64");

  try {
    const imgRes = await fetch(
      `https://api.github.com/repos/${opts.repo}/contents/${basePath}.${ext}`,
      {
        method: "PUT",
        headers: GITHUB_HEADERS(opts.token),
        body: JSON.stringify({
          message: `card(${datePart}-${rand}): save handwritten postcard ${ext.toUpperCase()}`,
          content: contentBase64,
        }),
      }
    );

    if (!imgRes.ok) return null;

    // Best-effort companion JSON upload (holds lossless vector strokes for future wall page)
    await fetch(
      `https://api.github.com/repos/${opts.repo}/contents/${basePath}.json`,
      {
        method: "PUT",
        headers: GITHUB_HEADERS(opts.token),
        body: JSON.stringify({
          message: `card(${datePart}-${rand}): save postcard metadata`,
          content: Buffer.from(
            JSON.stringify(opts.wallCardPayload, null, 2) + "\n",
            "utf8"
          ).toString("base64"),
        }),
      }
    ).catch(() => {});

    return `https://github.com/${opts.repo}/blob/main/${basePath}.${ext}?raw=true`;
  } catch {
    return null;
  }
}

/**
 * POST /api/postcard — delivers a short 140-character visitor postcard from `/contact`
 * into a private GitHub repository's Issues inbox (`POSTCARD_GITHUB_REPO`, default
 * `raiz-toff/Portfolio-Cardsandaccessories`) using `POSTCARD_GITHUB_TOKEN`.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request, "x-postcard-request")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let payload: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 32 * 1024) {
      return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    }
    payload = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Silent honeypot drop for automated form bots
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const message = sanitizeSingleLine(payload.message, MAX_MESSAGE_LEN + 1);
  if (message.length > MAX_MESSAGE_LEN) {
    return NextResponse.json(
      { error: `Message must be ${MAX_MESSAGE_LEN} characters or fewer` },
      { status: 400 }
    );
  }

  const hasRawSketch = payload.sketch !== undefined && payload.sketch !== null;
  const sketch = hasRawSketch ? validateSketchPayload(payload.sketch) : null;
  if (hasRawSketch && !sketch) {
    return NextResponse.json({ error: "Invalid drawing data" }, { status: 400 });
  }

  if (!message && !sketch) {
    return NextResponse.json(
      { error: "Write a note or draw on the card first" },
      { status: 400 }
    );
  }

  const ipKey = hashClientIp(request);
  if (isRateLimited(ipKey)) {
    return NextResponse.json(
      { error: "Rate limit reached. Try again in a few minutes." },
      { status: 429 }
    );
  }

  const token = (
    process.env.POSTCARD_GITHUB_TOKEN || process.env.GITHUB_TOKEN
  )?.trim();
  const repo = normalizeRepoSlug(
    process.env.POSTCARD_GITHUB_REPO || DEFAULT_REPO
  );

  if (!token || !REPO_PATTERN.test(repo)) {
    return NextResponse.json(
      { error: "Postcard inbox is not configured yet" },
      { status: 503 }
    );
  }

  const fromLabel = sanitizeSingleLine(payload.from, MAX_FROM_LEN) || "anywhere";
  const senderName = sanitizeSingleLine(payload.senderName, MAX_NAME_LEN);
  const replyTo = sanitizeSingleLine(payload.replyTo, MAX_REPLY_LEN);
  const wantsReply = Boolean(replyTo);
  const routeChain = sanitizeSingleLine(payload.route, MAX_ROUTE_LEN) || "direct → YYZ";
  const distanceKm =
    typeof payload.distanceKm === "number" && Number.isFinite(payload.distanceKm)
      ? Math.max(0, Math.round(payload.distanceKm))
      : null;
  const estimatedMs =
    typeof payload.estimatedMs === "number" && Number.isFinite(payload.estimatedMs)
      ? Math.max(1, Math.round(payload.estimatedMs))
      : null;

  const edgeCity = safeDecodeHeader(request.headers.get("x-vercel-ip-city"));
  const edgeCountry = safeDecodeHeader(request.headers.get("x-vercel-ip-country"));
  const edgeGeo = [edgeCity, edgeCountry].filter(Boolean).join(", ");

  const previewBase = message || "handwritten card";
  const preview =
    previewBase.length > 56
      ? `${previewBase.slice(0, 55).trimEnd()}…`
      : previewBase;
  const whoLabel = senderName
    ? `${senderName} (${fromLabel})`
    : fromLabel;
  const title = wantsReply
    ? `[Reply] ${whoLabel}: "${preview}"`
    : `Postcard from ${whoLabel}: "${preview}"`;

  const rttSummary = [
    estimatedMs !== null ? `~${estimatedMs} ms` : null,
    distanceKm !== null ? `${distanceKm.toLocaleString("en-US")} km` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const receivedAt = new Date().toISOString();

  // Shareable wall card data intentionally omits `replyTo` so private contact
  // details never enter public card datasets when approved for a future wall page.
  const wallCardPayload = {
    createdAt: receivedAt,
    from: fromLabel,
    ...(senderName ? { name: senderName } : {}),
    ...(message ? { message } : {}),
    route: routeChain,
    ...(distanceKm !== null ? { distanceKm } : {}),
    ...(estimatedMs !== null ? { estimatedMs } : {}),
    ...(sketch ? { sketch } : {}),
  };

  // Render 2× Retina PNG once (used for both GitHub mobile-compatible `.png` card
  // and inline Gmail notification attachment).
  const pngBase64 = sketch ? await renderPostcardPngBase64(sketch) : null;

  let repoCardUrl: string | null = null;
  let sketchImageUrl: string | null = null;
  if (sketch) {
    // Always archive `cards/<date>-<id>.png` + `.json` into the private repo
    repoCardUrl = await tryUploadCardAssets({
      repo,
      token,
      receivedAt,
      pngBase64,
      sketch,
      wallCardPayload,
    });

    // Prefer the public `image/png` Camo-compatible URL when deployed so the
    // GitHub iOS/Android mobile app renders it inside private-repo issues without
    // private-cookie auth blocks; fall back to `repoCardUrl` during localhost dev.
    const isLocal =
      siteUrl.hostname === "localhost" || siteUrl.hostname === "127.0.0.1";
    sketchImageUrl = !isLocal
      ? new URL(
          `/api/postcard/sketch?d=${encodeSketchToken(sketch)}`,
          siteUrl
        ).toString()
      : repoCardUrl;
  }

  const replyEmail = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(replyTo)
    ? replyTo
    : "";
  const { href: replyHref } = resolveReplyLink(replyTo);

  const renderData = {
    title,
    fromLabel,
    senderName,
    replyTo,
    replyEmail,
    replyHref,
    message,
    routeChain,
    distanceKm,
    estimatedMs,
    edgeGeo,
    receivedAt,
    sketchImageUrl,
    hasSketch: Boolean(sketch),
    wallCardPayload,
  };

  const issueMarkdown = buildPostcardIssueMarkdown(renderData);

  const labels = [
    "postcard",
    ...(sketch ? ["handwritten"] : []),
    ...(wantsReply ? ["reply-requested"] : []),
  ];

  try {
    const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: GITHUB_HEADERS(token),
      body: JSON.stringify({
        title,
        body: issueMarkdown,
        labels,
      }),
    });

    if (!ghRes.ok) {
      return NextResponse.json(
        { error: "Inbox unavailable. Use the email below." },
        { status: ghRes.status === 401 || ghRes.status === 403 || ghRes.status === 404 ? 503 : 502 }
      );
    }

    const issueData = (await ghRes.json().catch(() => null)) as {
      html_url?: string;
    } | null;

    // Optional $0 Google Apps Script email webhook (delivers design-system HTML email
    // with inline Signal+Guard PNG card & 1-click Reply-To header).
    const webhookUrl = process.env.POSTCARD_WEBHOOK_URL?.trim();
    if (webhookUrl && /^https:\/\/script\.google\.com\/macros\/s\//i.test(webhookUrl)) {
      const issueUrl =
        issueData?.html_url || `https://github.com/${repo}/issues`;
      const { html: htmlBody, text: textBody } = buildPostcardEmailHtml({
        ...renderData,
        issueUrl,
        hasInlinePng: Boolean(pngBase64),
      });

      await fetch(webhookUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          from: fromLabel,
          senderName,
          replyTo,
          replyEmail,
          message,
          route: routeChain,
          rtt: rttSummary,
          edgeGeo,
          receivedAt,
          issueUrl,
          htmlBody,
          textBody,
          ...(pngBase64 ? { pngBase64 } : {}),
        }),
      }).catch(() => {});
    }

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Network error delivering postcard" },
      { status: 502 }
    );
  }
}
