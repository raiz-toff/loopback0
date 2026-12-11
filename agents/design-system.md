# Design system

Rules for building and styling UI components, pages, and `/demo-lab` prototypes so they match the curated look of the main page (`src/app/page.tsx`, `src/components/panel.tsx`, `src/app/globals.css`) and do not drift into generic rounded/shadcn defaults.

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-12-11 | New UI (including `/demo-lab` routes like `/demo-lab/roadmap`) must match the curated architectural look of the main page: sharp centered rails (`border-x border-line`), hairline dividers (`screen-line-top`, `screen-line-bottom`, `stripe-divider`), and tight radii — not floating `rounded-2xl` wrappers or bubbly `rounded-full` pill clusters. |
| 2026-12-11 | Keep interactive roadmaps and dense diagrams clean on the canvas: use a single continuous spine and open a right-side slide-over drawer for written notes and attached labs/blogs/badges with thumbnails rather than cramming inline accordions or micro-icons onto cards. |
| 2026-12-11 | Never duplicate status counts in the same header, and prefer readable horizontal progress bars with unambiguous `done/total` math over cramped radar charts. |

## Page frame and dividers

- **Full-height centered rail:** Wrap page content in `bg-background text-foreground` with a centered rail `mx-auto max-w-7xl border-x border-line` (or `Panel` from `src/components/panel.tsx`). Do not float the whole page inside a padded `rounded-2xl` card on `bg-muted/40`.
- **Hairline dividers:** Use `screen-line-top`, `screen-line-bottom`, `border-line`, and `stripe-divider` between major bands.
- **Panel headers:** Separate card/panel headers from bodies with `border-b border-line` and compact padding (`px-4 py-2.5` or `px-3 py-1.5`).

## Border radius scale

Do not use `rounded-2xl`, `rounded-[14px]`, `rounded-xl`, or `rounded-full` for standard UI cards, filter bars, or status tags. Stick to the tight scale:

| Element | Radius |
| --- | --- |
| Page rails & full-bleed `Panel` sections | `rounded-none` |
| Cards, group containers, filter groups, drawer panels/boxes | `rounded-md` (6px) |
| Buttons, leaf pills, phase tags, status badges, active filter tabs | `rounded-sm` (4px) |
| Progress bars, resource type micro-badges, legend swatches | `rounded-xs` (2px) |

## Surfaces, borders, and colours

Use only the semantic tokens defined in `src/app/globals.css`. Do not introduce off-palette Tailwind colours (e.g. `purple-*`, `indigo-*`) or Fumadocs-only surfaces (`bg-fd-card`, `bg-fd-primary`) on custom portfolio UI:

- **Surfaces:** `bg-background` at rest; `hover:bg-muted/40` for interactive rows/cards; `bg-foreground text-background` for active segmented controls.
- **Borders:** `border-line` for default hairlines; `border-border` on hover or emphasis; `border-dashed border-line` for queued/unstarted items.
- **Accents:**
  - Keep structural lines (spines, connectors, phase headers, default card borders) **neutral zinc** (`border-border` / `border-line` / `text-foreground`) so they never clash with status colours.
  - `brand-green` (`#2E7D46` light / `#4D9E65` dark) — muted T568B green for completed / done status (avoid neon `led-green`).
  - `brand-orange` (`#D9711F` light / `#E07D32` dark) — warm T568B orange for in-progress / active focus (avoid yellow `led-amber`).
  - Zinc neutrals (`foreground`, `muted-foreground`, `muted`) for everything else.

## Typography

- **UI & headings:** Geist Sans (`font-sans`), `font-medium tracking-tight` for headings (avoid heavy `font-bold` blocks).
- **Metadata, counts, dates, status tags, section labels:** Geist Mono (`font-mono text-xs` or `text-[11px]`) with `tabular-nums` for numbers.

## Cards and interactive controls

- **Consistent status placement:** Place status badges in the **top-right** of cards when shown; do not mix bottom-left on parents and top-right on children.
- **One clear action per card:** Avoid cramming competing corner micro-icons (`+`, `×`, bare diagonal arrows, share icons) on the same card. Put secondary actions (share, full notes, attached resource cards with thumbnails) inside a slide-over drawer.
- **No truncation on primary labels:** Give pills and cards room to wrap (`leading-snug`) instead of clipping titles with `truncate` when canvas width is available.
