# Handwritten notes

How Rajkumar's S Pen notes get from the tablet onto the site. Read this before you add a note to a page, change a note page template, or touch `scripts/notes/` or `<HandNote>`.

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-11-28 | He writes notes with the S Pen in Samsung Notes and Notein, on page templates made for him, and shares the written pages on the site. |
| 2026-11-28 | The page must go onto the site "cleanly without any hassle" and take the site's colours in light and dark mode. |
| 2026-11-28 | The page follows his PersonalDesignSystem, not the old cable-colour look. He rejected the first version (conductor stripe, monospace labels): "need more my design system". |
| 2026-11-28 | He chose the notes page with the full title block, the grey **Summary** card and the blue site link: "I'll go with this guy". |
| 2026-11-28 | The pages are drawn by code. He tried an image model (Gemini) for the design and stopped it: "it's making worse than what you made". |
| 2026-11-28 | Notes are not all the same kind: "sometime just some notes sometime some sort of labs". So there is more than one page. |
| 2026-11-28 | He shares a note as a PDF or as images. Both must work. |
| 2026-11-28 | He asked for a page "without anything, just the page with watermark, only top and bottom, so it's clearer". The page stays full size; the top and bottom must not take the note space. This is the `clean` page. |
| 2026-11-28 | How he uses them: "i will use one with title and stuff when new topic start and other time i use the base one". `notes` is the title sheet, `clean` is the base sheet. |
| 2026-11-28 | He asked for "a small one that i will use to jot down a idea a diagram or small note that doesnt take full space but still within design system". This is the `card`. |
| 2026-11-28 | He asked for "one default scratchpad one". This is the `scratch` page. |
| 2026-11-28 | He asked for a colour palette for the pens, then for pen sizes. |
| 2026-11-28 | He asked for dark versions, and for the base sheet to have "those dots and side margin of my design system". |

## The pieces

```text
scripts/notes/
├── layout.mjs     page size, colours and mark positions, shared by the two scripts
├── pages.mjs      draws the blank pages            npm run notes:pages
└── import.mjs     turns a written page into layers npm run notes:add
src/components/docs/hand-note.tsx     <HandNote>, registered in mdx.tsx
public/notes/<slug>/                  the layers of one imported note
private/note-template/                the blank pages (png, pdf, svg) and proofs (gitignored)
```

## The pages

`npm run notes:pages` writes each page to `private/note-template/`, in three folders: `png/`, `pdf/` and `svg/`. Put a PNG or a PDF on the tablet. A page is 1600 x 2560 and the card is 1600 x 1000; the PNG and PDF are drawn at twice that size.

Each page comes in two paper colours. The light file is `<page>-page`; the dark file is `<page>-page-dark`. The colours of both are in `THEMES` in `layout.mjs`.

| Page | Header | Use it for | Sections |
| --- | --- | --- | --- |
| `notes` | Full | The title sheet: the first page of a new topic | Cues, Notes, Summary |
| `lab` | Full | A lab, sheet 1: the plan | Topology, Addressing table |
| `lab-work` | Slim | A lab, sheet 2: the work | Configure, Verify, Troubleshoot |
| `plain` | Slim | Anything else, and page 2 onward of any note | One dot grid |
| `clean` | None | The base sheet: every page after the title sheet | A dot grid between two side rails. A small RN mark at the top, the name line at the bottom |
| `scratch` | None | The default scratchpad: working things out, subnet maths, rough tables | A squared grid over the whole page. No mark at the top; the name line at the bottom |
| `card` | None | One idea, one diagram or a short note. A small landscape sheet, 1600 x 1000 | A dot grid between two side rails. A small RN mark at the top, the name line at the bottom |

The lab sections use the same names as the lab-guide layout in [lab-guides.md](lab-guides.md), so a handwritten lab maps onto a guide.

### Rules for a page

These keep the page inside his design system and keep the import working. A page that breaks one will not share cleanly.

- Draw every page in `pages.mjs`. Never use a generated or hand-edited image as a page.
- The paper is one flat colour: `#F8F8F6` on the light page, `#09090B` on the dark page (`THEMES` in `layout.mjs`). No texture, gradient or shadow. The import removes exactly this colour.
- Everything printed on the page is neutral grey, except the RN mark, one small Saffron dot and the site link in Night. Neutral marks take the site's text colour; coloured marks do not.
- Use the RN mark from `public/logo.svg` as it is. The cable colours appear nowhere else on the page.
- Labels are Figtree 700, uppercase, 24 px, 0.06em spacing. No monospace and no second typeface.
- Lines are 2 px hairlines in `#E2E2DE` (`#27272A` on the dark page). Hatching is `#09090B` at 15%. Corners are 24 px. No shadows.
- A page is 1600 x 2560 px and the card is 1600 x 1000 px. Both have 96 px margins and a 44 px dot pitch. A line that crosses the dot grid sits on the grid.
- If you move a mark, change `MARK_HEADER`, `MARK_TOP`, `MARK_FOOTER` or `MARK_CARD` in `layout.mjs`. To add a sheet of a new shape, add it to `FORMATS` there. The import redraws the mark at those positions.
- Rendering needs the Figtree font on the machine (`~/.fonts/Figtree[wght].ttf`, from Google Fonts). Without it the labels fall back to another sans face.

## How a note gets onto the site

1. Rajkumar writes on a page and exports it from the app as a PDF or as images.
1. Copy the export to this machine. Keep it out of the repository, for example in `private/`.
1. Run the import. Give a slug and the files, one image for each page, in order.

   ```bash
   npm run notes:add -- ospf-basics private/ospf-1.png private/ospf-2.png --proof
   ```

   For a PDF, give the one file. Every page is imported and the PDF is copied for download.

   ```bash
   npm run notes:add -- ospf-basics private/ospf.pdf --proof
   ```

1. Open `private/note-template/proof-<slug>.png`. It shows each page as the site will show it, light on the left and dark on the right. Check that the writing is complete in both.
1. Paste the tag that the import prints into the MDX page. Write the `alt` text: one sentence that says what the note covers.

   ```mdx
   <HandNote slug="ospf-basics" alt="OSPF neighbour states and the DR election, with a three-router sketch." />
   ```

1. Open the page in light and dark mode and at phone width.

Each run replaces `public/notes/<slug>/`. To update a note, run the import again with the same slug.

### What the import does

For each page, `import.mjs`:

1. Picks the format, page or card, from the shape of the image. Then it resizes the image to that format's size.
1. Measures the paper colour from the four corners. It uses the measured colour, so a small colour shift in the export does no harm. A dark measurement means the page was written on dark paper.
1. Gives every pixel an alpha value: how far it is from the paper. Paper becomes transparent.
1. Sorts each mark into one of two layers. Grey and black marks go to the ink layer. Coloured marks go to the colour layer.
1. Clears the places where the RN mark sits and draws the real mark there. The mark's cream conductors are close to the paper colour and would vanish in dark mode.

It writes these files to `public/notes/<slug>/`:

| File | Contents |
| --- | --- |
| `page-<n>-ink.webp` | Grey and black marks as an alpha mask. This holds the page lines, labels, dots and black handwriting |
| `page-<n>-colour.webp` | Coloured ink and the RN mark, for light mode |
| `page-<n>-colour-dark.webp` | The same, for dark mode |
| | Coloured ink keeps its colour on the theme it was written for. For the other theme it is mixed 35% toward white or black |
| `note.json` | The size of each page, and whether a PDF was copied. `<HandNote>` reads it |
| `<slug>.pdf` | The source PDF, only when the input was a PDF |

`<HandNote>` takes only `slug` and `alt`. It reads `note.json` for the pages and their shapes, so a card shows as a short sheet and a page as a tall one. A note can mix pages and cards.

`<HandNote>` stacks the layers. It paints the ink mask in `bg-foreground`, so black writing is dark in light mode and light in dark mode. Then it shows the light or the dark colour image. The note has no paper of its own; the site background shows through.

## What Rajkumar needs to do when he writes

- Use the pen set below. Each pen has one colour for light paper and one for dark paper.

  | Pen | Use it for | Light paper | Dark paper |
  | --- | --- | --- | --- |
  | Black (White on dark) | Normal writing | `#09090B` | `#FAFAFA` |
  | Night | Headings and key terms | `#0A71B1` | `#58A9E9` |
  | Glacier | Diagrams and devices | `#087988` | `#4EB2C2` |
  | Leaf | Commands, and what works | `#048233` | `#4CBC64` |
  | Ember | Errors, and what broke | `#E04F1A` | `#FC7145` |
  | Saffron | The one thing to remember | `#B67703` | `#F2AF54` |
  | Pencil | Side notes and guide lines | `#686C73` | `#9EA2A9` |

- The set is `PENS` in `scripts/notes/layout.mjs`. `npm run notes:pages` also draws the reference cards `pen-palette` and `pen-palette-dark` in `private/note-template/png/`.
- The colours come from the PersonalDesignSystem ramps. The jobs are a proposal from 2026-11-28; Rajkumar has not confirmed them.
- Black and Pencil are neutral, so the site paints them in its text colour. The other five keep their colour.
- Use four pen sizes. The widths are in page pixels on the 1600 px wide page.

  | Size | Width | Use it for |
  | --- | --- | --- |
  | Fine | 4 px | Pencil, side notes, small labels |
  | Regular | 6 px | Normal writing |
  | Bold | 9 px | Headings, boxes in a diagram |
  | Marker | 14 px | One underline or one frame |

- The apps use their own size numbers. To find them, open `pen-sizes` (or `pen-sizes-dark`) from `private/note-template/png/` as a page in the app. Draw beside each sample, change the pen size until the line matches, and write the app's number in the **App size** cell.
- Do not write thinner than Fine. A note is shown at less than half its size on a phone, and a thinner line fades out.
- The sizes are `PEN_SIZES` in `scripts/notes/layout.mjs`. They are a proposal from 2026-11-28; the app numbers are not known yet.
- A note can mix light and dark pages. Each page is read on its own.
- Do not use a highlighter over text. A pale wash is close to the paper colour. The import treats it as faint grey.
- Do not change the page colour or the template in the app.
- Do not write personal data on a page that will be shared. The repository and the site are public.

## Limits and open items

- **PDF input needs `pdftoppm`.** It is not installed on the server (checked 2026-11-28). Install it with `sudo apt install poppler-utils`, or export the note as images. Image input works now.
- **Not tried on the tablet yet.** Tested on 2026-11-28 with JPEGs that had drawn strokes, on light and dark paper, and with one annotated screenshot. Nobody has imported a real export from Samsung Notes or Notein. The export size and ratio of each app are unknown. The import warns when an image has neither the page shape nor the card shape.
- **The handwriting is not text.** Search engines and screen readers get only the `alt` sentence. Put the facts that matter in the page text as well.
- **Hairlines may be faint on the tablet.** If he cannot see the lines while he writes, darken `BORDER` in `layout.mjs` and run `npm run notes:pages`.

## Checks before you finish

1. Run the import with `--proof` and read the proof in both themes.
1. Open the page that holds the note in light mode, dark mode and at phone width.
1. Read the note for personal data before you commit `public/notes/<slug>/`.
1. Run `npm run lint` and `npm run types:check`.
