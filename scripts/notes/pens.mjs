/**
 * Draws the pen reference cards, for light and for dark paper:
 * `pen-palette` (every pen with its hex code and its job) and
 * `pen-sizes` (each size at its true width, with space to match it in the app).
 *
 * Usage: `npm run notes:pages` runs this after the pages. Writes to `private/note-template/png` and `svg`.
 * The pens are `PENS` and the sizes are `PEN_SIZES` in `layout.mjs`.
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { M, R, CW, THEMES, RAIL, MARK_RATIO, MARK_CARD, CARD_W, CARD_PAGE_H, G, PENS, PEN_SIZES } from './layout.mjs';

const OUT = 'private/note-template';
const markInner = fs.readFileSync('public/logo.svg', 'utf8').replace(/<\/?svg[^>]*>/g, '');
const text = (x, y, t, { size = 28, weight = 400, fill, anchor = 'start', spacing = 0 }) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Figtree" font-weight="${weight}" font-size="${size}" letter-spacing="${spacing}" fill="${fill}">${t}</text>`;

/**
 * A pen stroke sample.
 * @param {number} x Left end.
 * @param {number} y Centre line.
 * @param {string} colour Stroke colour.
 * @returns {string} An SVG path of a short wavy line.
 */
function stroke(x, y, colour, width = 7) {
  let d = `M${x} ${y}`;
  for (let i = 6; i <= 220; i += 6) d += ` L${x + i} ${(y + 12 * Math.sin(i / 11)).toFixed(1)}`;
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/**
 * Writes one card as SVG and as a PNG at twice the size.
 * @param {string} name File name without extension.
 * @param {string} svg SVG source.
 * @param {string} paper Paper colour, for flattening.
 * @returns {Promise<void>}
 */
async function writeCard(name, svg, paper) {
  fs.writeFileSync(`${OUT}/svg/${name}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 144 }).resize(CARD_W * 2, CARD_PAGE_H * 2).flatten({ background: paper }).png({ compressionLevel: 9 }).toFile(`${OUT}/png/${name}.png`);
  console.log(`${name}: svg, png`);
}

/**
 * The parts every card shares: paper, side rails, mark, title and name line.
 * @param {typeof THEMES.light} c Theme colours.
 * @param {string} title Title at the top right.
 * @param {string} body SVG of the card's content.
 * @returns {string} The whole card as SVG.
 */
function card(c, title, body) {
  const base = CARD_PAGE_H - 70;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_PAGE_H}" viewBox="0 0 ${CARD_W} ${CARD_PAGE_H}">
<rect width="${CARD_W}" height="${CARD_PAGE_H}" fill="${c.paper}"/>
<line x1="${M - RAIL}" y1="0" x2="${M - RAIL}" y2="${CARD_PAGE_H}" stroke="${c.border}" stroke-width="2"/>
<line x1="${R + RAIL}" y1="0" x2="${R + RAIL}" y2="${CARD_PAGE_H}" stroke="${c.border}" stroke-width="2"/>
<svg x="${MARK_CARD.x}" y="${MARK_CARD.y}" width="${MARK_CARD.w}" height="${MARK_CARD.w * MARK_RATIO}" viewBox="0 0 584 400">${markInner}</svg>
${text(R, MARK_CARD.y + 32, title, { size: 24, weight: 700, fill: c.muted, anchor: 'end', spacing: 1.44 })}
${body}
${text(M, base, 'Rajkumar Neupane', { weight: 600, fill: c.ink })}
${text(R, base, 'rajkumarneupane.com', { size: 24, fill: c.link, anchor: 'end' })}
</svg>`;
}

for (const [theme, c] of Object.entries(THEMES)) {
  const top = 150, rowH = 98;
  const rows = PENS.map((pen, i) => {
    const y = top + i * rowH, mid = y + rowH / 2, colour = pen[theme];
    const name = theme === 'dark' && pen.darkName ? pen.darkName : pen.name;
    return `${i ? `<line x1="${M}" y1="${y}" x2="${R}" y2="${y}" stroke="${c.border}" stroke-width="2"/>` : ''}
${stroke(M + 24, mid, colour)}
${text(M + 300, mid + 11, name, { size: 32, weight: 600, fill: c.ink })}
${text(M + 520, mid + 10, colour.toUpperCase(), { fill: c.muted })}
${text(R - 24, mid + 10, pen.role, { fill: c.muted, anchor: 'end' })}`;
  }).join('');
  const suffix = theme === 'light' ? '' : `-${theme}`;
  await writeCard(`pen-palette${suffix}`, card(c, `PENS FOR ${theme.toUpperCase()} PAPER`, `
<rect x="${M}" y="${top}" width="${CW}" height="${PENS.length * rowH}" rx="24" fill="none" stroke="${c.border}" stroke-width="2"/>
${rows}`), c.paper);

  // Size card: each size drawn at its true width, a dotted space to try the pen in, and a cell for the app's number.
  const label = (x, y, t) => text(x, y, t, { size: 24, weight: 700, fill: c.muted, spacing: 1.44 });
  const hair = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c.border}" stroke-width="2"/>`;
  const headH = 56, sizeH = 150, tryX = M + 20 * G, appX = M + 27 * G, tableH = headH + PEN_SIZES.length * sizeH;
  const sizeRows = PEN_SIZES.map((size, i) => {
    const y = top + headH + i * sizeH, mid = y + sizeH / 2;
    return `${hair(M, y, R, y)}
${stroke(M + 24, mid, c.ink, size.px)}
${text(M + 300, mid - 6, size.name, { size: 32, weight: 600, fill: c.ink })}
${text(M + 300, mid + 34, size.use, { size: 24, fill: c.muted })}`;
  }).join('');
  await writeCard(`pen-sizes${suffix}`, card(c, `PEN SIZES FOR ${theme.toUpperCase()} PAPER`, `
<defs><pattern id="d" x="${tryX}" y="${top + headH}" width="${G}" height="${G}" patternUnits="userSpaceOnUse">
<circle cx="${G / 2}" cy="${G / 2}" r="2.2" fill="${c.ink}" fill-opacity="0.2"/></pattern></defs>
<rect x="${tryX}" y="${top + headH}" width="${appX - tryX}" height="${PEN_SIZES.length * sizeH}" fill="url(#d)"/>
<rect x="${M}" y="${top}" width="${CW}" height="${tableH}" rx="24" fill="none" stroke="${c.border}" stroke-width="2"/>
${hair(tryX, top, tryX, top + tableH)}${hair(appX, top, appX, top + tableH)}
${label(M + 24, top + 38, 'SAMPLE')}${label(M + 300, top + 38, 'SIZE')}${label(tryX + 24, top + 38, 'TRY IT HERE')}${label(appX + 24, top + 38, 'APP SIZE')}
${sizeRows}`), c.paper);
}
