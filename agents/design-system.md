# Design system

Authoritative specification for building and styling every route and UI component across Rajkumar Neupane's portfolio (`src/app/globals.css`, `src/components/ui/*`). Enforced automatically by `npm run design:check` (part of `npm run lint`).

## The owner's choices

Rajkumar decided and locked these visually in `/demo-lab`. Do not change or dilute any of them without asking him first.

| Date | Choice |
| --- | --- |
| 2026-12-30 | **Component Architecture (`shadcn` `base-mira`):** Use compact `base-mira` proportions (`@base-ui/react`) from `src/components/ui/` — `h-7` (`28px`) default buttons/inputs, `ring-1 ring-foreground/10` cards (no heavy solid card borders or soft SaaS drop-shadows), `h-8` tabs, and `default-translucent` (`82%` neutral + `backdrop-blur-md`) top navbar and popovers with `subtle` (`bg-muted`) active/hover highlights. |
| 2026-12-30 | **Concentric Small Radius Scale (`--radius: 0.45rem`):** Outer cards, popovers, covers, and avatar use `rounded-lg` (`0.45rem` = `7.2px`); buttons, inputs, nav pills, and row hover targets use `rounded-md` (`5.76px`); badges, tags, chips, and inner row thumbnails use **compact `rounded-sm` (`4.32px`)**. Never use `rounded-xl`, `rounded-2xl`, `rounded-[14px]`, or `rounded-full` pill buttons/badges. |
| 2026-12-30 | **Typography Trio (Vercel `geist` v1.10.0):** Use **`Geist Serif Regular`** (`heading-serif`, weight `400`, `-0.02em` tracking) on **`H1` and `H2` headings only**; **`Geist Sans`** (`font-sans`) on body prose, list rows, and compact controls; **`Geist Mono`** (`font-mono`, `zero` + `tnum` + `ss11`) on dates, reading times, stacks, protocol/hardware tags, CLI blocks, email, and right-aligned row metadata. Keep `Caveat` (`font-handwritten`) strictly for handwritten notes. Never use ALL-CAPS tracked-out eyebrows. |
| 2027-01-02 | **Zero-Chroma Pure-Neutral Surfaces + Chromatic Night Blue Signal (`IndexOfRajkumar/ui/*`):** Keep `90%+` of surfaces strictly zero-chroma (`R = G = B`: `#FFFFFF` / `#FAFAFA` light, `#0A0A0A` / `#111111` / `#171717` / `#262626` dark, `rgb(255 255 255 / 0.10)` dark hairline border — never blue-tinted Tailwind `zinc`). Reserve Chromatic Night Blue (`#0A71B1` light / `#58A9E9` dark) for `--primary` buttons, `--link` underlined prose links, `--ring` focus rings, and `<Mermaid />` connectors. Style callouts with uniform `1px` `--border` (zero `3px` colored left-border strips) and opaque `--popover` menus (zero glass blur on popovers/chart tooltips). |
| 2027-01-02 | **Two-Tier T568A Folded-Ribbon `RN` Mark:** Render full `858x534` T568A folded-ribbon `RN` (`/logo.svg`, `<RNMark />`) at `>= 24px` and pixel-snapped `16x16` folded single `R` (`/favicon.svg`, `<RNMark variant="small" />`) below `24px`. |
| 2026-12-30 | **Signature Line Motif (`Signal + Guard Stitch`) & Zero-Shift `max-w-3xl` Rail:** Centered pages (`/` Home, `/blog`, `/blog/[slug]`, `/blog/tags/*`, `/gallery`, `/about`, `/contact`) all share the identical `max-w-3xl` (`48rem`) `<SignalRail>` (`src/components/ui/signal-rail.tsx`) — an outer `1px` solid signal trace paired with an inner `1px` (`3px` air gap) `2px/4px` micro-stitched PCB via guard trace (`--guard-stitch`: `10%` light / `7%` dark) and `5×5px` square PCB via test-pads at `<SignalDivider />` section joints and pinned at the `56px` sticky navbar junction. 3-column Fumadocs (`/docs/*`) keeps Spacious layout's clean `7.2px` inset `#nd-page-panel` with **no** extra `Signal + Guard Stitch` lines on `#nd-sidebar` or `#nd-page hr`. Do not reintroduce Chánh Đại's bleeding `screen-line-*` crosshairs or `stripe-divider` diagonal hatch bands. |
| 2026-12-11 | Keep interactive roadmaps and dense diagrams clean on the canvas: use a single continuous spine and open a right-side slide-over drawer for written notes and attached labs/blogs/badges rather than cramming inline accordions or corner micro-icons onto cards. |

## Shared UI primitives (`src/components/ui/`)

Always compose pages from these primitives instead of hand-rolling raw Tailwind containers:

- `SignalRail` & `SignalDivider` (`src/components/ui/signal-rail.tsx`) — `max-w-3xl` centered column with sticky navbar via pads and full-bleed section joints.
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter` (`src/components/ui/card.tsx`) — `rounded-lg` (`7.2px`), `ring-1 ring-foreground/10`, default (`p-4`) and compact `size="sm"` (`px-3.5 py-3`).
- `Button` (`src/components/ui/button.tsx`) — `default`, `outline`, `secondary`, `ghost`, `link` across `xs` (`h-5`), `sm` (`h-6`), `default` (`h-7`), `lg` (`h-8`), and `icon` (`size-7`).
- `Badge` (`src/components/ui/badge.tsx`) — compact `4.32px` (`rounded-sm`, `h-5`, `text-[11px]`) in pure-neutral `default`, `secondary`, `outline`, and `muted`.
- `Input` (`src/components/ui/input.tsx`) & `Tabs` (`src/components/ui/tabs.tsx`).

## Corner radius scale

`--radius` is `0.45rem` (`7.2px`) in `src/app/globals.css`:

| Element | Class | Computed Radius |
| --- | --- | --- |
| Cards, popovers, cover images, portrait | `rounded-lg` | `0.45rem` (`7.2px`) |
| Buttons, inputs, top-nav links, list row hover targets | `rounded-md` | `calc(0.45rem * 0.8)` (`5.76px`) |
| Badges, tags, step checkboxes, inner row/peek thumbnails | `rounded-sm` | `calc(0.45rem * 0.6)` (`4.32px`) |
| Keycaps (`Kbd`), inline micro-icons | `rounded-xs` | `calc(0.45rem * 0.45)` (`3.24px`) |

## Automated drift check

`npm run design:check` (`scripts/check-design-tokens.mjs`, wired into `npm run lint`) scans the enforced UI routes and components and fails CI/lint if any edit introduces:

1. Off-scale radii (`rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-[14px]`, etc.).
2. Chromatic Tailwind UI utility classes (`emerald-*`, `green-*`, `blue-*`, `indigo-*`, `violet-*`, `purple-*`, `amber-*`, `orange-*`, `cyan-*`, `teal-*`).
3. Retired upstream chrome (`stripe-divider`, `screen-line-top`, `screen-line-bottom`).
