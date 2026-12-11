/**
 * Turns a written S Pen note page or card into layers the site can show in light and dark mode.
 *
 * Usage:
 *   npm run notes:add -- <slug> <file> [more files]   # images (png, jpg, webp), one per page, in order
 *   npm run notes:add -- <slug> <file.pdf>            # every page of a PDF (needs `pdftoppm`)
 *   add --proof to also write a light and dark preview to private/note-template/
 *
 * Writes to public/notes/<slug>/:
 *   page-<n>-ink.webp          grey and black marks as an alpha mask; the site paints it in the text colour
 *   page-<n>-colour.webp       coloured ink and the RN mark, for light mode
 *   page-<n>-colour-dark.webp  the same, for dark mode
 * A page may be written on the light or the dark paper; the ink is shifted for the other theme.
 *   note.json                  { pages: [{ width, height }], pdf }
 *   <slug>.pdf                 the source PDF, when the input was a PDF
 *
 * How it works and why: agents/handwritten-notes.md.
 *
 * @throws {Error} On a missing slug or file, a PDF without `pdftoppm`, or an unreadable image.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { W as PAGE_W, PAPERS_RGB, MARK_RATIO, FORMATS } from './layout.mjs';

/** Marks fainter than this are treated as paper. Removes export noise. */
const ALPHA_FLOOR = 0.012;
/** A pixel whose channels differ by less than this is neutral ink. */
const NEUTRAL_SPREAD = 40;
/** Below this alpha a mark is too faint to read its hue, so it counts as neutral. */
const FAINT = 0.1;
/** How far coloured ink is mixed toward white (for the dark site) or black (for the light site). */
const SHIFT = 0.35;
/** The measured paper may differ from the template by this much per channel before a warning. */
const PAPER_DRIFT = 12;

const args = process.argv.slice(2);
const proof = args.includes('--proof');
const [slug, ...inputs] = args.filter((a) => a !== '--proof');
if (!slug || inputs.length === 0 || !/^[a-z0-9-]+$/.test(slug)) {
  throw new Error('Usage: npm run notes:add -- <slug> <file> [more files] [--proof]   (slug: lowercase letters, digits, hyphens)');
}
for (const f of inputs) if (!fs.existsSync(f)) throw new Error(`File not found: ${f}`);

/**
 * Rasterises a PDF, one PNG per page.
 * @param {string} pdf Path of the PDF.
 * @returns {string[]} Paths of the page images, in page order.
 * @throws {Error} When `pdftoppm` is not installed.
 */
function pdfPages(pdf) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'note-'));
  try {
    execFileSync('pdftoppm', ['-png', '-scale-to-x', String(PAGE_W), '-scale-to-y', '-1', pdf, path.join(dir, 'p')]);
  } catch (e) {
    if (e.code === 'ENOENT') {
      throw new Error('PDF input needs pdftoppm. Install it (sudo apt install poppler-utils), or export the note as images.');
    }
    throw e;
  }
  return fs.readdirSync(dir).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((f) => path.join(dir, f));
}

/**
 * Measures the paper colour from the four page corners.
 * @param {Buffer} px Raw RGB pixels of the page.
 * @param {number} W Page width in pixels.
 * @param {number} H Page height in pixels.
 * @returns {number[]} Median [r, g, b] of the corner samples.
 */
function measurePaper(px, W, H) {
  const samples = [[], [], []];
  for (const [cx, cy] of [[20, 20], [W - 60, 20], [20, H - 60], [W - 60, H - 60]]) {
    for (let y = cy; y < cy + 40; y += 2) {
      for (let x = cx; x < cx + 40; x += 2) {
        const i = (y * W + x) * 3;
        for (let c = 0; c < 3; c++) samples[c].push(px[i + c]);
      }
    }
  }
  return samples.map((s) => s.sort((a, b) => a - b)[s.length >> 1]);
}

/**
 * Renders the RN mark for one mark box.
 * @param {{x: number, y: number, w: number}} box Position and width on the page.
 * @returns {Promise<{input: Buffer, left: number, top: number}>} A sharp composite entry.
 */
async function markOverlay(box) {
  const input = await sharp('public/logo.svg', { density: 300 }).resize(Math.round(box.w), Math.round(box.w * MARK_RATIO)).png().toBuffer();
  return { input, left: Math.round(box.x), top: Math.round(box.y) };
}

/**
 * Splits one written page into its layers.
 * @param {string} file Path of the page image.
 * @returns {Promise<{ink: Buffer, colour: Buffer, marks: object[], darkPaper: boolean, W: number, H: number}>} Raw grey+alpha ink, raw RGBA colour, the mark boxes to redraw, whether the page was written on dark paper, and the page size.
 */
async function splitPage(file) {
  const meta = await sharp(file).metadata();
  const ratio = meta.height / meta.width;
  // The format is the one whose shape is closest: the tall page or the small card.
  const fmt = FORMATS.reduce((best, f) => (Math.abs(Math.log(ratio / (f.h / f.w))) < Math.abs(Math.log(ratio / (best.h / best.w))) ? f : best));
  const { w: W, h: H } = fmt;
  if (Math.abs(ratio - H / W) / (H / W) > 0.015) {
    console.warn(`  warning: ${path.basename(file)} is ${meta.width}x${meta.height}, not the ${W}x${H} shape of the ${fmt.name}. It is stretched to fit, so marks may sit off the page lines.`);
  }
  // Any transparency in the export counts as paper; which paper is decided after measuring.
  const { data: rgba } = await sharp(file).resize(W, H, { fit: 'fill' }).ensureAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  let opaque = [[], [], []];
  for (let i = 0; i < rgba.length; i += 4 * 997) if (rgba[i + 3] > 250) for (let c = 0; c < 3; c++) opaque[c].push(rgba[i + c]);
  const guess = opaque[0].length ? opaque.map((v) => v.sort((x, y) => x - y)[v.length >> 1]) : PAPERS_RGB.light;
  const px = Buffer.alloc(W * H * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    const t = rgba[i + 3] / 255;
    for (let c = 0; c < 3; c++) px[j + c] = Math.round(rgba[i + c] * t + guess[c] * (1 - t));
  }

  const paper = measurePaper(px, W, H);
  // Dark paper has light ink, so "how far from paper" is measured upward.
  const darkPaper = paper[0] + paper[1] + paper[2] < 384;
  const expected = darkPaper ? PAPERS_RGB.dark : PAPERS_RGB.light;
  if (paper.some((v, c) => Math.abs(v - expected[c]) > PAPER_DRIFT)) {
    console.warn(`  warning: paper measured rgb(${paper.join(', ')}), expected rgb(${expected.join(', ')}). Using the measured colour.`);
  }

  const pad = (b) => ({ x0: b.x - 4, y0: b.y - 4, x1: b.x + b.w + 4, y1: Math.ceil(b.y + b.w * MARK_RATIO + 4) });
  const always = fmt.always.map(pad);
  // Marks that only some pages have, such as the title-block mark and the small top mark.
  const optional = fmt.maybe.map((box) => ({ box, ...pad(box), chroma: 0 }));
  const inside = (r, x, y) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1;
  const ink = Buffer.alloc(W * H * 2);       // grey + alpha; grey stays 0
  const colour = Buffer.alloc(W * H * 4);    // RGBA

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2];
      if (y < 300 && Math.max(r, g, b) - Math.min(r, g, b) > 60) {
        for (const o of optional) if (inside(o, x, y)) o.chroma++;
      }
      if (always.some((r) => inside(r, x, y))) continue;   // these marks are always redrawn

      // Alpha is how far the pixel is from paper; the colour is what ink gives that pixel at that alpha.
      let a, cr, cg, cb;
      if (darkPaper) {
        a = Math.min(1, Math.max(0, (r - paper[0]) / (255 - paper[0]), (g - paper[1]) / (255 - paper[1]), (b - paper[2]) / (255 - paper[2])));
        if (a < ALPHA_FLOOR) continue;
        cr = Math.min(255, paper[0] + (r - paper[0]) / a);
        cg = Math.min(255, paper[1] + (g - paper[1]) / a);
        cb = Math.min(255, paper[2] + (b - paper[2]) / a);
      } else {
        a = Math.min(1, Math.max(0, (paper[0] - r) / paper[0], (paper[1] - g) / paper[1], (paper[2] - b) / paper[2]));
        if (a < ALPHA_FLOOR) continue;
        cr = Math.max(0, paper[0] - (paper[0] - r) / a);
        cg = Math.max(0, paper[1] - (paper[1] - g) / a);
        cb = Math.max(0, paper[2] - (paper[2] - b) / a);
      }
      if (a < FAINT || Math.max(cr, cg, cb) - Math.min(cr, cg, cb) < NEUTRAL_SPREAD) {
        ink[i * 2 + 1] = Math.round(a * 255);
      } else {
        colour[i * 4] = cr; colour[i * 4 + 1] = cg; colour[i * 4 + 2] = cb; colour[i * 4 + 3] = Math.round(a * 255);
      }
    }
  }

  // A mark is on the page when its box is mostly coloured. Clear the box; the real mark is drawn there.
  const marks = [...fmt.always];
  for (const o of optional) {
    if (o.chroma / ((o.x1 - o.x0) * (o.y1 - o.y0)) < 0.15) continue;
    marks.push(o.box);
    for (let y = o.y0; y < o.y1; y++) {
      for (let x = o.x0; x < o.x1; x++) {
        const i = y * W + x;
        ink[i * 2 + 1] = 0;
        colour[i * 4 + 3] = 0;
      }
    }
  }
  return { ink, colour, marks, darkPaper, W, H };
}

/**
 * Shifts coloured ink toward white or black so it reads on the other theme.
 * @param {Buffer} rgba Raw RGBA pixels.
 * @param {number} target 255 to lighten (for the dark site), 0 to darken (for the light site).
 * @returns {Buffer} A copy with each colour mixed toward the target by SHIFT.
 */
function shiftInk(rgba, target) {
  const out = Buffer.from(rgba);
  for (let i = 0; i < out.length; i += 4) {
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(out[i + c] + (target - out[i + c]) * SHIFT);
  }
  return out;
}

const outDir = path.join('public/notes', slug);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const pageFiles = [];
for (const f of inputs) {
  if (/\.pdf$/i.test(f)) {
    pageFiles.push(...pdfPages(f));
    fs.copyFileSync(f, path.join(outDir, `${slug}.pdf`));
  } else {
    pageFiles.push(f);
  }
}

const webp = { lossless: true, effort: 6 };
const proofTiles = [];
const sizes = [];
for (const [n, file] of pageFiles.entries()) {
  const page = n + 1;
  console.log(`page ${page}: ${path.basename(file)}`);
  const { ink, colour, marks: boxes, darkPaper, W, H } = await splitPage(file);
  sizes.push({ width: W, height: H });
  const marks = await Promise.all(boxes.map(markOverlay));

  const inkPng = await sharp(ink, { raw: { width: W, height: H, channels: 2 } }).png().toBuffer();
  await sharp(inkPng).webp(webp).toFile(path.join(outDir, `page-${page}-ink.webp`));
  const layer = (buf) => sharp(buf, { raw: { width: W, height: H, channels: 4 } }).composite(marks).png().toBuffer();
  // Ink keeps its colour on the theme it was written for and is shifted for the other one.
  const light = await layer(darkPaper ? shiftInk(colour, 0) : colour);
  const dark = await layer(darkPaper ? colour : shiftInk(colour, 255));
  await sharp(light).webp(webp).toFile(path.join(outDir, `page-${page}-colour.webp`));
  await sharp(dark).webp(webp).toFile(path.join(outDir, `page-${page}-colour-dark.webp`));

  if (proof) {
    // What the site shows: the ink mask painted in the theme's text colour, then the colour layer.
    const view = async (bg, fg, col) => {
      const a = await sharp(inkPng).extractChannel('alpha').toBuffer();
      const paint = await sharp({ create: { width: W, height: H, channels: 3, background: fg } }).joinChannel(a).png().toBuffer();
      return sharp({ create: { width: W, height: H, channels: 3, background: bg } })
        .composite([{ input: paint }, { input: col }]).png().toBuffer();
    };
    proofTiles.push(await sharp(await view('#f8f8f6', '#09090b', light)).resize(800).toBuffer());
    proofTiles.push(await sharp(await view('#09090b', '#fafafa', dark)).resize(800).toBuffer());
  }
}

const hasPdf = fs.existsSync(path.join(outDir, `${slug}.pdf`));
fs.writeFileSync(path.join(outDir, 'note.json'), `${JSON.stringify({ pages: sizes, pdf: hasPdf }, null, 2)}\n`);

if (proof) {
  fs.mkdirSync('private/note-template', { recursive: true });
  const sheet = `private/note-template/proof-${slug}.png`;
  // One row for each page: light on the left, dark on the right.
  const tiles = [];
  let top = 0;
  for (let i = 0; i < proofTiles.length; i += 2) {
    tiles.push({ input: proofTiles[i], left: 0, top }, { input: proofTiles[i + 1], left: 840, top });
    top += Math.round((800 * sizes[i / 2].height) / sizes[i / 2].width) + 20;
  }
  await sharp({ create: { width: 1640, height: top - 20, channels: 3, background: '#808080' } }).composite(tiles).png().toFile(sheet);
  console.log(`proof: ${sheet}`);
}

console.log(`\nWrote ${pageFiles.length} page(s) to ${outDir}/`);
console.log(`MDX: <HandNote slug="${slug}" alt="One sentence that says what the note covers." />`);
