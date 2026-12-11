/**
 * Shared geometry and colours for the S Pen note pages.
 * Used by `pages.mjs` (draws the blank pages) and `import.mjs` (turns a written page into site layers).
 * All sizes are in page pixels on a 1600 x 2560 page. See `agents/handwritten-notes.md`.
 */

/** Page width and height in pixels (16:10 portrait). */
export const W = 1600;
export const H = 2560;

/** Side margin, dot pitch, right edge and content width. */
export const M = 96;
export const G = 44;
export const R = W - M;
export const CW = W - 2 * M;

/**
 * Colours printed on a page, per paper colour (PersonalDesignSystem light and dark tokens).
 * `paper` is the one flat paper colour; `import.mjs` removes it.
 */
export const THEMES = {
  light: {
    paper: '#f8f8f6', ink: '#09090b', muted: '#71717a', border: '#e2e2de',
    card: '#efefec', cardMuted: '#5f6369', link: '#0a71b1', saffron: '#f2af54',
  },
  dark: {
    paper: '#09090b', ink: '#fafafa', muted: '#8e8e98', border: '#27272a',
    card: '#18181b', cardMuted: '#8e8e98', link: '#58a9e9', saffron: '#f2af54',
  },
};

/** Paper colours as [r, g, b], for the import's drift check. */
export const PAPERS_RGB = { light: [248, 248, 246], dark: [9, 9, 11] };

/** Side rails of the `clean` page: hairlines just outside the content column. */
export const RAIL = 32;

/** RN mark aspect ratio (height / width) of `public/logo.svg`. */
export const MARK_RATIO = 400 / 584;

/** Where the RN mark sits. `import.mjs` redraws the real mark in these boxes. */
export const MARK_HEADER = { x: M + 50, y: 188, w: 140 };
export const MARK_FOOTER = { x: M, y: 2416, w: 64 };
/** The small mark at the top of the `clean` page. */
export const MARK_TOP = { x: M, y: 64, w: 64 };

/** Size of the small card and the place of its one mark. */
export const CARD_W = 1600;
export const CARD_PAGE_H = 1000;
export const MARK_CARD = { x: M, y: 56, w: 64 };

/**
 * The page formats the import knows. It picks the one whose ratio is closest to the input.
 * `always` marks are redrawn on every page; `maybe` marks only when the page has them.
 */
export const FORMATS = [
  { name: 'page', w: W, h: H, always: [MARK_FOOTER], maybe: [MARK_HEADER, MARK_TOP] },
  { name: 'card', w: CARD_W, h: CARD_PAGE_H, always: [], maybe: [MARK_CARD] },
];

/** Vertical anchors shared by the pages. */
export const CARD_Y = 2068;
export const CARD_H = 264;
export const FOOT = 2364;

/**
 * The pen set. Each pen has a colour for light paper and one for dark paper,
 * both from PersonalDesignSystem ramps. `pens.mjs` draws the reference card.
 */
export const PENS = [
  { name: 'Black', role: 'Normal writing', light: '#09090b', dark: '#fafafa', darkName: 'White' },
  { name: 'Night', role: 'Headings and key terms', light: '#0a71b1', dark: '#58a9e9' },
  { name: 'Glacier', role: 'Diagrams and devices', light: '#087988', dark: '#4eb2c2' },
  { name: 'Leaf', role: 'Commands, and what works', light: '#048233', dark: '#4cbc64' },
  { name: 'Ember', role: 'Errors, and what broke', light: '#e04f1a', dark: '#fc7145' },
  { name: 'Saffron', role: 'The one thing to remember', light: '#b67703', dark: '#f2af54' },
  { name: 'Pencil', role: 'Side notes and guide lines', light: '#686c73', dark: '#9ea2a9' },
];

/**
 * Pen sizes, as stroke widths in page pixels on the 1600 px wide page.
 * The apps use their own size numbers, so `pens.mjs` draws a card to match them by eye.
 */
export const PEN_SIZES = [
  { name: 'Fine', px: 4, use: 'Pencil, side notes, small labels' },
  { name: 'Regular', px: 6, use: 'Normal writing' },
  { name: 'Bold', px: 9, use: 'Headings, boxes in a diagram' },
  { name: 'Marker', px: 14, use: 'One underline or one frame' },
];
