/**
 * Draws the blank S Pen note pages and writes them as SVG, PNG and PDF.
 *
 * Usage: `npm run notes:pages` (writes to `private/note-template/png`, `pdf` and `svg`).
 *
 * Pages: `notes` (cues, notes, summary), `lab` (topology, addressing),
 * `lab-work` (configure, verify, troubleshoot), `plain` (dot grid, also the continuation sheet),
 * `clean` (the base sheet: dot grid between side rails, mark at the top, name line at the bottom).
 * `scratch` (the default scratchpad: a squared grid over the whole page),
 * `card` (a small landscape sheet, 1600 x 1000, for one idea or diagram).
 * Every page is written in a light and a dark paper colour.
 * The look follows PersonalDesignSystem. Rules and reasons: `agents/handwritten-notes.md`.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import sharp from 'sharp';
import {
  W, H, M, G, R, CW, THEMES, RAIL, MARK_RATIO, MARK_HEADER, MARK_FOOTER, MARK_TOP, MARK_CARD,
  CARD_W, CARD_PAGE_H, CARD_Y, CARD_H, FOOT,
} from './layout.mjs';

const OUT = 'private/note-template';
const END = CARD_Y + CARD_H;
const markInner = fs.readFileSync('public/logo.svg', 'utf8').replace(/<\/?svg[^>]*>/g, '');

/**
 * Draws every page in one theme.
 * @param {typeof THEMES.light} c The theme's colours.
 * @returns {Record<string, string>} Page name to SVG source.
 */
function drawPages(c) {
  const mark = ({ x, y, w }) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${w * MARK_RATIO}" viewBox="0 0 584 400">${markInner}</svg>`;
  const label = (x, y, t, fill = c.muted) =>
    `<text x="${x}" y="${y}" font-family="Figtree" font-weight="700" font-size="24" letter-spacing="1.44" fill="${fill}">${t.toUpperCase()}</text>`;
  const hair = (x1, y1, x2, y2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c.border}" stroke-width="2"/>`;
  const hatch = (y) => `<rect x="${M}" y="${y}" width="${CW}" height="24" fill="url(#hatch)"/>`;
  const dots = (y, rows) => `<rect x="${M}" y="${y}" width="${CW}" height="${rows * G}" fill="url(#dots${y})"/>`;
  const dotDef = (y) => `<pattern id="dots${y}" x="${M}" y="${y}" width="${G}" height="${G}" patternUnits="userSpaceOnUse">
<circle cx="${G / 2}" cy="${G / 2}" r="2.2" fill="${c.ink}" fill-opacity="0.2"/></pattern>`;
  const cardBox = (y, h, name) => `<rect x="${M}" y="${y}" width="${CW}" height="${h}" rx="24" fill="${c.card}" stroke="${c.border}" stroke-width="2"/>
<circle cx="${M + 36}" cy="${y + 40}" r="8" fill="${c.saffron}"/>${label(M + 56, y + 48, name, c.cardMuted)}`;

  // Full header: a title block with the mark and four cells. The dot field starts at TOP.
  const tb = { y: 96, h: 280, split: 336, right: 1184 };
  const TOP = 496;
  const head = ([a, b, d, e]) => `
<rect x="${M}" y="${tb.y}" width="${CW}" height="${tb.h}" rx="24" fill="none" stroke="${c.border}" stroke-width="2"/>
${hair(tb.split, tb.y, tb.split, tb.y + tb.h)}${hair(tb.right, tb.y, tb.right, tb.y + tb.h)}
${hair(tb.split, tb.y + tb.h / 2, R, tb.y + tb.h / 2)}
${mark(MARK_HEADER)}
${label(tb.split + 28, tb.y + 48, a)}${label(tb.right + 28, tb.y + 48, b)}
${label(tb.split + 28, tb.y + tb.h / 2 + 48, d)}${label(tb.right + 28, tb.y + tb.h / 2 + 48, e)}
${hatch(tb.y + tb.h + 32)}`;

  // Slim header: one row of three cells and no mark. The footer carries the mark.
  const sl = { y: 96, h: 112, date: 1008, page: 1272 };
  const SLIM_TOP = 328;
  const slim = ([a, b, d]) => `
<rect x="${M}" y="${sl.y}" width="${CW}" height="${sl.h}" rx="24" fill="none" stroke="${c.border}" stroke-width="2"/>
${hair(sl.date, sl.y, sl.date, sl.y + sl.h)}${hair(sl.page, sl.y, sl.page, sl.y + sl.h)}
${label(M + 28, sl.y + 44, a)}${label(sl.date + 28, sl.y + 44, b)}${label(sl.page + 28, sl.y + 44, d)}
${hatch(sl.y + sl.h + 32)}`;

  const footText = `${mark(MARK_FOOTER)}
<text x="${M + 84}" y="${FOOT + 84}" font-family="Figtree" font-weight="600" font-size="28" fill="${c.ink}">Rajkumar Neupane</text>
<text x="${R}" y="${FOOT + 84}" text-anchor="end" font-family="Figtree" font-weight="400" font-size="24" fill="${c.link}">rajkumarneupane.com</text>`;
  const foot = `${hatch(FOOT)}${footText}`;

  const pages = {
    // Title sheet: starts a topic.
    notes: () => {
      const cueX = M + 9 * G, rows = 35;
      return { head: head(['Topic', 'Date', 'Source', 'Page']), defs: dotDef(TOP), body: `
${label(M, TOP - 20, 'Cues')}${label(cueX + 28, TOP - 20, 'Notes')}
${dots(TOP, rows)}${hair(cueX, TOP, cueX, TOP + rows * G)}
${cardBox(CARD_Y, CARD_H, 'Summary')}` };
    },
    // Lab, sheet 1: the plan. Matches "Topology and addressing" in the lab-guide layout.
    lab: () => {
      const topoRows = 22, tY = TOP + topoRows * G + 72, rowH = 64, headH = 56;
      const nRows = Math.floor((END - tY - headH) / rowH), tH = headH + nRows * rowH;
      const cols = [['Device', 320], ['Interface', 352], ['IP address', 448], ['VLAN', 288]];
      let x = M;
      let table = `<rect x="${M}" y="${tY}" width="${CW}" height="${tH}" rx="24" fill="none" stroke="${c.border}" stroke-width="2"/>`;
      cols.forEach(([name, w], i) => {
        table += label(x + 28, tY + 38, name) + (i ? hair(x, tY, x, tY + tH) : '');
        x += w;
      });
      for (let i = 0; i < nRows; i++) table += hair(M, tY + headH + i * rowH, R, tY + headH + i * rowH);
      return { head: head(['Lab', 'Date', 'Platform', 'Page']), defs: dotDef(TOP), body: `
${label(M, TOP - 20, 'Topology')}${dots(TOP, topoRows)}
${label(M, tY - 20, 'Addressing')}${table}` };
    },
    // Lab, sheet 2: the work.
    'lab-work': () => {
      const rows = 38, vX = M + 20 * G;
      return { head: slim(['Lab', 'Date', 'Page']), defs: dotDef(SLIM_TOP), body: `
${label(M, SLIM_TOP - 20, 'Configure')}${label(vX + 28, SLIM_TOP - 20, 'Verify')}
${dots(SLIM_TOP, rows)}${hair(vX, SLIM_TOP, vX, SLIM_TOP + rows * G)}
${cardBox(CARD_Y, CARD_H, 'Troubleshoot')}` };
    },
    // Plain sheet with a slim header.
    plain: () => ({ head: slim(['Topic', 'Date', 'Page']), defs: dotDef(SLIM_TOP), body: `
${label(M, SLIM_TOP - 20, 'Notes')}${dots(SLIM_TOP, 45)}` }),
    // Base sheet: every page after the title sheet. The whole page is note space:
    // a dot grid between two side rails, the mark at the top, the name line at the bottom.
    clean: () => {
      const y = 152, rows = 50;
      return { head: mark(MARK_TOP), defs: dotDef(y), foot: footText, body: `
${hair(M - RAIL, 0, M - RAIL, H)}${hair(R + RAIL, 0, R + RAIL, H)}${dots(y, rows)}` };
    },
    // Scratchpad: the default sheet for working things out. A squared grid over the whole page,
    // nothing at the top, the name line at the bottom.
    scratch: () => {
      const y = 96, rows = 51, h = rows * G;
      let grid = '';
      for (let i = 1; i < CW / G; i++) grid += `<line x1="${M + i * G}" y1="${y}" x2="${M + i * G}" y2="${y + h}"/>`;
      for (let i = 1; i < rows; i++) grid += `<line x1="${M}" y1="${y + i * G}" x2="${R}" y2="${y + i * G}"/>`;
      return { head: '', defs: '', foot: footText, body: `
<g stroke="${c.border}" stroke-width="1.5">${grid}</g>
<rect x="${M}" y="${y}" width="${CW}" height="${h}" rx="24" fill="none" stroke="${c.border}" stroke-width="2"/>` };
    },
    // Card: a small landscape sheet for one idea, one diagram or a short note.
    // Same parts as the base sheet, with one mark and a plain name line.
    card: () => {
      const y = 140, rows = 16, base = CARD_PAGE_H - 70;
      return { w: CARD_W, h: CARD_PAGE_H, head: mark(MARK_CARD), defs: dotDef(y), body: `
${hair(M - RAIL, 0, M - RAIL, CARD_PAGE_H)}${hair(R + RAIL, 0, R + RAIL, CARD_PAGE_H)}${dots(y, rows)}`, foot: `
<text x="${M}" y="${base}" font-family="Figtree" font-weight="600" font-size="28" fill="${c.ink}">Rajkumar Neupane</text>
<text x="${R}" y="${base}" text-anchor="end" font-family="Figtree" font-weight="400" font-size="24" fill="${c.link}">rajkumarneupane.com</text>` };
    },
  };

  const out = {};
  for (const [name, make] of Object.entries(pages)) {
    const { head: top, defs, body, foot: bottom = foot, w = W, h = H } = make();
    out[name] = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
<rect width="2" height="12" fill="${c.ink}" fill-opacity="0.15"/></pattern>${defs}</defs>
<rect width="${w}" height="${h}" fill="${c.paper}"/>${top}${body}${bottom}</svg>`;
  }
  return out;
}

/**
 * Wraps one RGB image as a single-page PDF.
 * @param {Buffer} rgb Raw RGB pixels, 3 bytes per pixel.
 * @param {number} w Image width in pixels.
 * @param {number} h Image height in pixels.
 * @returns {Buffer} The PDF file. The page is 600 pt wide and keeps the image's shape.
 */
function pdfFromRgb(rgb, w, h) {
  const img = zlib.deflateSync(rgb, { level: 9 });
  const ph = Math.round((600 * h) / w);
  const content = Buffer.from(`q 600 0 0 ${ph} 0 0 cm /Im0 Do Q`);
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
    [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${img.length} >>\nstream\n`, img, '\nendstream'],
    [`<< /Length ${content.length} >>\nstream\n`, content, '\nendstream'],
  ];
  const parts = [Buffer.from('%PDF-1.4\n')];
  const offsets = [];
  let pos = parts[0].length;
  objs.forEach((o, i) => {
    const body = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), ...[].concat(o).map((p) => Buffer.from(p)), Buffer.from('\nendobj\n')]);
    offsets.push(pos);
    parts.push(body);
    pos += body.length;
  });
  const xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
  return Buffer.concat([...parts, Buffer.from(xref)]);
}

for (const dir of ['png', 'pdf', 'svg']) fs.mkdirSync(`${OUT}/${dir}`, { recursive: true });
for (const [theme, colours] of Object.entries(THEMES)) {
  for (const [page, svg] of Object.entries(drawPages(colours))) {
    const name = theme === 'light' ? `${page}-page` : `${page}-page-${theme}`;
    fs.writeFileSync(`${OUT}/svg/${name}.svg`, svg);
    // PNG and PDF are drawn at twice the page size, for the tablet.
    const size = await sharp(Buffer.from(svg)).metadata();
    const big = sharp(Buffer.from(svg), { density: 144 }).resize(size.width * 2, size.height * 2).flatten({ background: colours.paper });
    await big.clone().png({ compressionLevel: 9 }).toFile(`${OUT}/png/${name}.png`);
    const { data, info } = await big.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true });
    fs.writeFileSync(`${OUT}/pdf/${name}.pdf`, pdfFromRgb(data, info.width, info.height));
    console.log(`${name}: svg, png, pdf`);
  }
}
