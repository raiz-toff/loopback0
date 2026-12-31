export type PostcardRenderData = {
  title: string;
  fromLabel: string;
  senderName: string;
  replyTo: string;
  replyEmail: string;
  replyHref: string | null;
  message: string;
  routeChain: string;
  distanceKm: number | null;
  estimatedMs: number | null;
  edgeGeo: string;
  receivedAt: string;
  sketchImageUrl: string | null;
  hasSketch: boolean;
  wallCardPayload: Record<string, unknown>;
};

function escHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Neutralize GitHub @mentions and raw HTML tags inside Markdown issue bodies. */
export function escapeForGitHubMarkdown(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/(^|[^A-Za-z0-9._+-])@([A-Za-z0-9_-])/g, "$1@\u200B$2");
}

/** Parse a visitor's reply handle/email/URL into a safe href (when clickable) and Markdown snippet. */
export function resolveReplyLink(raw: string): {
  href: string | null;
  markdown: string;
} {
  if (!raw) return { href: null, markdown: "" };
  const safe = escapeForGitHubMarkdown(raw);

  if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(raw)) {
    const href = `mailto:${encodeURI(raw)}`;
    return { href, markdown: `[${safe}](${href})` };
  }
  if (/^https?:\/\/[^\s<>"]+$/i.test(raw)) {
    const href = encodeURI(raw);
    return { href, markdown: `[${safe}](${href})` };
  }
  if (
    /^(?:www\.)?(?:linkedin\.com|x\.com|twitter\.com|github\.com|instagram\.com)\/[^\s<>"]+$/i.test(
      raw
    )
  ) {
    const href = encodeURI(`https://${raw.replace(/^www\./i, "")}`);
    return { href, markdown: `[${safe}](${href})` };
  }
  return { href: null, markdown: `\`${raw.replace(/`/g, "")}\`` };
}

function formatUtcDisplay(iso: string): string {
  // e.g. "2026-12-31 · 00:03 UTC"
  return `${iso.slice(0, 10)} · ${iso.slice(11, 16)} UTC`;
}

/**
 * Formats the GitHub Issue body cleanly for both desktop GitHub and GitHub Mobile:
 * top monospace telemetry chips, native `[!IMPORTANT]` reply callout when a visitor
 * asked for a response, editorial quote + handwritten card image, and folded JSON.
 */
export function buildPostcardIssueMarkdown(data: PostcardRenderData): string {
  const { markdown: replyMd } = resolveReplyLink(data.replyTo);
  const originDisplay = data.edgeGeo
    ? `${data.fromLabel} (${data.edgeGeo})`
    : data.fromLabel;

  const chips = [
    `\`${originDisplay.replace(/`/g, "")} → YYZ\``,
    data.estimatedMs !== null ? `\`~${data.estimatedMs} ms\`` : null,
    data.distanceKm !== null
      ? `\`${data.distanceKm.toLocaleString("en-US")} km\``
      : null,
    `\`${formatUtcDisplay(data.receivedAt)}\``,
  ]
    .filter(Boolean)
    .join(" · ");

  const blocks: string[] = [chips];

  if (data.replyTo) {
    const who = data.senderName
      ? `${escapeForGitHubMarkdown(data.senderName)} — ${replyMd}`
      : replyMd;
    blocks.push(["", "> [!IMPORTANT]", `> **Reply to:** ${who}`].join("\n"));
  } else if (data.senderName) {
    blocks.push(`\n**From:** ${escapeForGitHubMarkdown(data.senderName)}`);
  }

  if (data.message) {
    blocks.push(
      ["", `> ${escapeForGitHubMarkdown(data.message)}`].join("\n")
    );
  }

  if (data.sketchImageUrl) {
    blocks.push(["", `![Handwritten postcard](${data.sketchImageUrl})`].join("\n"));
  } else if (data.hasSketch) {
    blocks.push("\n<!-- sketch-slot -->");
  }

  blocks.push(
    [
      "",
      "---",
      "",
      "| Field | Value |",
      "| --- | --- |",
      data.replyTo ? `| **Reply to** | ${replyMd} |` : null,
      data.senderName
        ? `| **Name** | ${escapeForGitHubMarkdown(data.senderName)} |`
        : null,
      `| **Origin** | ${escapeForGitHubMarkdown(originDisplay)} |`,
      `| **Subsea path** | \`${data.routeChain.replace(/`/g, "")}\` |`,
      data.estimatedMs !== null || data.distanceKm !== null
        ? `| **Telemetry** | \`${[
            data.estimatedMs !== null ? `~${data.estimatedMs} ms` : null,
            data.distanceKm !== null
              ? `${data.distanceKm.toLocaleString("en-US")} km`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}\` |`
        : null,
      `| **Received** | \`${data.receivedAt}\` |`,
      "",
      "<details>",
      "<summary>Wall card JSON (excludes private reply info)</summary>",
      "",
      "```json",
      JSON.stringify(data.wallCardPayload, null, 2),
      "```",
      "</details>",
    ]
      .filter((line): line is string => line !== null)
      .join("\n")
  );

  return blocks.join("\n");
}

/**
 * Builds an email-client-safe HTML notification styled after the portfolio's
 * locked `base-mira` design system:
 * - Pure neutral monochrome (`#ffffff`, `#fafafa`, `#f4f4f5`, `#e4e4e7`, `#71717a`, `#18181b`)
 * - 3px T568B 8-conductor brand stripe along the top edge (`<ReadingStripe />` motif)
 * - Weight-400 serif headline (`Geist Serif` / `Georgia` fallback), sans prose, tabular mono cells
 * - 2×2 architectural hairline box grid matching `SiteFooter`
 * - Concentric `7px` outer card / `6px` buttons / `4px` badge radii
 */
export function buildPostcardEmailHtml(
  data: PostcardRenderData & { issueUrl: string; hasInlinePng: boolean }
): { html: string; text: string } {
  const originDisplay = data.edgeGeo
    ? `${data.fromLabel} (${data.edgeGeo})`
    : data.fromLabel;
  const rttDisplay =
    [
      data.estimatedMs !== null ? `~${data.estimatedMs} ms` : null,
      data.distanceKm !== null
        ? `${data.distanceKm.toLocaleString("en-US")} km`
        : null,
    ]
      .filter(Boolean)
      .join(" · ") || "direct";
  const utcLabel = formatUtcDisplay(data.receivedAt);

  const serifStack =
    "'Geist Serif', Georgia, Cambria, 'Times New Roman', Times, serif";
  const sansStack =
    "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const monoStack =
    "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

  const badgeHtml = data.replyTo
    ? `<span style="display:inline-block;padding:3px 7px;border-radius:4px;background-color:#18181b;color:#ffffff;font-family:${monoStack};font-size:10.5px;line-height:1.2;font-weight:500;">reply requested</span>`
    : `<span style="display:inline-block;padding:3px 7px;border-radius:4px;background-color:#f4f4f5;border:1px solid #e4e4e7;color:#52525b;font-family:${monoStack};font-size:10.5px;line-height:1.2;">note only</span>`;

  const messageHtml = data.message
    ? `<div style="margin:0 0 ${data.hasInlinePng ? "14px" : "0"};font-family:${sansStack};font-size:15px;line-height:1.65;color:#18181b;">${escHtml(
        data.message
      )}</div>`
    : "";

  const sketchHtml = data.hasInlinePng
    ? `<div style="margin:0;"><img src="cid:postcard" alt="Handwritten postcard" style="display:block;width:100%;max-width:496px;height:auto;border-radius:6px;border:1px solid #e4e4e7;background-color:#fafafa;" /></div>`
    : "";

  const replyCellValue = data.replyTo
    ? data.replyHref
      ? `<a href="${escHtml(
          data.replyHref
        )}" style="color:#18181b;font-weight:600;text-decoration:underline;text-underline-offset:3px;">${escHtml(
          data.replyTo
        )}</a>`
      : `<span style="color:#18181b;font-weight:600;">${escHtml(
          data.replyTo
        )}</span>`
    : `<span style="color:#a1a1aa;">none left</span>`;

  const primaryReplyBtn =
    data.replyTo && data.replyHref
      ? `<a href="${escHtml(
          data.replyHref
        )}" style="display:inline-block;height:28px;line-height:28px;padding:0 12px;margin-right:8px;border-radius:6px;background-color:#18181b;color:#ffffff;font-family:${sansStack};font-size:12px;font-weight:500;text-decoration:none;">Reply to ${escHtml(
          data.senderName || data.fromLabel
        )}</a>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#f4f4f5;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:7px;overflow:hidden;">
          <!-- T568B 8-conductor 3px brand stripe -->
          <tr>
            <td style="padding:0;line-height:0;font-size:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="12.5%" height="3" style="background-color:#E8A972;"></td>
                  <td width="12.5%" height="3" style="background-color:#D9711F;"></td>
                  <td width="12.5%" height="3" style="background-color:#7EB38F;"></td>
                  <td width="12.5%" height="3" style="background-color:#2B5799;"></td>
                  <td width="12.5%" height="3" style="background-color:#7B97C2;"></td>
                  <td width="12.5%" height="3" style="background-color:#2E7D46;"></td>
                  <td width="12.5%" height="3" style="background-color:#A48D7A;"></td>
                  <td width="12.5%" height="3" style="background-color:#63452E;"></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Editorial Header -->
          <tr>
            <td style="padding:18px 22px 15px;border-bottom:1px solid #e4e4e7;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle" style="padding-right:12px;">
                    <div style="font-family:${monoStack};font-size:10.5px;color:#71717a;margin-bottom:4px;">rajkumarneupane.com / contact</div>
                    <div style="font-family:${serifStack};font-size:21px;font-weight:400;letter-spacing:-0.02em;line-height:1.2;color:#18181b;">Postcard from ${escHtml(
                      data.senderName || data.fromLabel
                    )}</div>
                  </td>
                  <td valign="top" align="right" style="white-space:nowrap;">
                    ${badgeHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Note & Handwritten Drawing Stage -->
          <tr>
            <td style="padding:18px 22px;">
              ${messageHtml}
              ${sketchHtml}
            </td>
          </tr>

          <!-- 2×2 Architectural Hairline Box Grid (matches SiteFooter) -->
          <tr>
            <td style="padding:0;border-top:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7;background-color:#fafafa;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <tr>
                  <td width="50%" valign="top" style="padding:11px 16px 11px 22px;border-right:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7;">
                    <div style="font-family:${monoStack};font-size:10px;color:#71717a;margin-bottom:4px;">origin</div>
                    <div style="font-family:${monoStack};font-size:12px;color:#18181b;">${escHtml(
                      originDisplay
                    )}</div>
                  </td>
                  <td width="50%" valign="top" style="padding:11px 22px 11px 16px;border-bottom:1px solid #e4e4e7;">
                    <div style="font-family:${monoStack};font-size:10px;color:#71717a;margin-bottom:4px;">reply to</div>
                    <div style="font-family:${monoStack};font-size:12px;word-break:break-all;">${replyCellValue}</div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" valign="top" style="padding:11px 16px 11px 22px;border-right:1px solid #e4e4e7;">
                    <div style="font-family:${monoStack};font-size:10px;color:#71717a;margin-bottom:4px;">subsea path</div>
                    <div style="font-family:${monoStack};font-size:11.5px;color:#18181b;">${escHtml(
                      data.routeChain
                    )}</div>
                  </td>
                  <td width="50%" valign="top" style="padding:11px 22px 11px 16px;">
                    <div style="font-family:${monoStack};font-size:10px;color:#71717a;margin-bottom:4px;">telemetry</div>
                    <div style="font-family:${monoStack};font-size:12px;color:#18181b;">${escHtml(
                      rttDisplay
                    )}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Action Bar -->
          <tr>
            <td style="padding:14px 22px;background-color:#ffffff;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle">
                    ${primaryReplyBtn}<a href="${escHtml(
                      data.issueUrl
                    )}" style="display:inline-block;height:28px;line-height:26px;padding:0 11px;border-radius:6px;border:1px solid #e4e4e7;background-color:#ffffff;color:#18181b;font-family:${sansStack};font-size:12px;font-weight:500;text-decoration:none;">GitHub inbox &#8599;</a>
                  </td>
                  <td valign="middle" align="right" style="font-family:${monoStack};font-size:10.5px;color:#71717a;white-space:nowrap;">
                    ${escHtml(utcLabel)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    data.title,
    "",
    data.message || "(Handwritten postcard attached)",
    "",
    data.replyTo ? `Reply to: ${data.replyTo}` : null,
    `Origin: ${originDisplay}`,
    `Subsea path: ${data.routeChain} (${rttDisplay})`,
    `Received: ${utcLabel}`,
    `GitHub inbox: ${data.issueUrl}`,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  return { html, text };
}
