# Writing guide & MDX components

Personal reference of reusable interactive and visual components available when writing blog posts (`content/blog/`), lab guides (`content/docs/labs/`, `content/docs/ccna-labs/`), and notes. Every component below is registered in `src/components/docs/mdx.tsx` and works directly in `.mdx` files with no imports.

> Before finalizing any prose, run every draft through [human-writing.md](human-writing.md) (Sections 1 to 10, including the Final QC procedure).

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-12-11 | Keep a single writing guide listing cool reusable MDX components so they are easy to remember and drop into future blogs and notes. |
| 2026-12-30 | `<Mark>` inside `<MarkerText>` defaults to pure-neutral monochrome ink/wash (`--foreground` tokens from [design-system.md](design-system.md)) — omit `color` so annotations match light and dark mode automatically. |
| 2026-12-25 | Changelogs use the collapsible `<Changelog>` rail (`defaultOpen="latest"`) and are always written in clean, short language: one short, plain line per change with no backstory paragraphs inside entries. |
| 2026-12-31 | Whenever an AI-generated diagram/graphic or a scrappy-but-working script/tool is shared, place `<SlopTag />` (`image created by AI · you might find it sloppy` or `kind="work"`) right above it. |

---

## Component toolbox

### 1. Hand-drawn text annotations (`<MarkerText>` & `<Mark>`)

Source: `src/components/kokonutui/marker-text.tsx` (Kokonut UI). Draws animated hand-sketched highlights, underlines, circles, boxes, or strikethroughs when scrolled into view.

**Best for:** Pulling the reader's eye to one key metric, mistake, or turning point in a blog post or personal note. Use sparingly (1–2 per post).

```mdx
<MarkerText>
  I studied 19 days straight, completed{" "}
  <Mark type="highlight">300+ lab topologies</Mark>, and passed
  the <Mark type="circle">CCNA</Mark> on the first attempt.
</MarkerText>
```

| Prop | Component | Options / Notes |
| --- | --- | --- |
| `type` | `<Mark>` | `"highlight"` · `"underline"` · `"circle"` · `"box"` · `"strike"` |
| `color` | `<Mark>` | Defaults to pure-neutral monochrome ink/wash (`var(--foreground)` tokens); omit unless an explicit override is requested |
| `strokeWidth` | `<Mark>` | Pen width in `px` (optional) |
| `show` | `<MarkerText>` | Omit to animate once on scroll; pass `true`/`false` to control manually |
| `gap` | `<MarkerText>` | Milliseconds between consecutive marks |
| `as` | `<MarkerText>` | Wrapper tag (`"p"`, `"h2"`, `"div"`, etc.) |

---

### 2. Handwritten S Pen notes (`<HandNote>`)

Source: `src/components/docs/hand-note.tsx` (see `agents/handwritten-notes.md` for the tablet export pipeline).

**Best for:** Embedding real handwritten diagrams or study sheets drawn on your tablet.

```mdx
<HandNote slug="ospf-lsa-types" alt="Handwritten OSPF LSA types cheat sheet" />
```

---

### 3. Interactive network figures & topologies

| Component | Source | Best for |
| --- | --- | --- |
| `<NetFigure>` | `src/components/figures/net-figure.tsx` | Animated packet-flow and protocol figures (see `.claude/skills/net-figure/SKILL.md`) |
| `<Topology>` | `src/components/docs/topology.tsx` | Embedded Marrow interactive network topology diagrams (`public/projects/network-map/*.html`) |
| `<Mermaid>` | `src/components/docs/mermaid.tsx` | Quick flowcharts, sequence diagrams, and state machines |

---

### 4. Inline networking hardware & lab badges

| Component | Source | Best for |
| --- | --- | --- |
| `<DeviceLink>` | `src/components/docs/device-link.tsx` | Linked router/switch/host callouts |
| `<CableBadge>` | `src/components/docs/cable-badge.tsx` | Physical link/cable type badges |

---

### 5. Release and post changelogs (`<Changelog>` & `<ChangelogEntry>`)

Source: `src/components/docs/changelog.tsx`. Draws one `1px` vertical hairline spine where each release entry is **collapsible** (newest release open by default with a filled `5×5px` square PCB via node; older entries collapsed to one compact row with hollow neutral square nodes, tabular dates, and monospace version/commit chips).

**Mandatory writing rule (clean & short language):** Keep every changelog entry short and plain. Never put backstory paragraphs inside `<ChangelogEntry>`, avoid multi-clause sentences, and write each bullet as one short, direct sentence (around 8 to 15 words) stating what changed.

**Best for:** Appending dated release histories or post-publication updates to project blog posts and docs while keeping the notes as editable Markdown inside `.mdx`.

```mdx
## Changelog

<Changelog>
  <ChangelogEntry
    version="v0.2.0+"
    date="2026-12-22"
    title="Native Windows broker"
    commit="8708a9b"
    href="https://github.com/raiz-toff/GiveItAccess/commit/8708a9b"
    tags={["Windows", "DPAPI"]}
  >
    - Added Named Pipe transport and caller SID verification.
    - Cached Windows Hello admin prompts per caller for 30 minutes.
  </ChangelogEntry>

  <ChangelogEntry version="v0.2.0" date="2026-12-20" title="Plain values and instant wait">
    - Added `plain` and `labels` keys to `actions.toml`.
    - Replaced 2-second polling with event-driven `gia wait`.
  </ChangelogEntry>
</Changelog>
```

| Prop | Component | Options / Notes |
| --- | --- | --- |
| `version` | `<ChangelogEntry>` | Monospace version chip, e.g. `"v0.2.0"` (optional) |
| `date` | `<ChangelogEntry>` | ISO or short date string shown in `tabular-nums` |
| `title` | `<ChangelogEntry>` | Short, sentence-case headline for the update |
| `commit` | `<ChangelogEntry>` | Short commit hash or PR label; becomes a link when `href` is set (optional) |
| `href` | `<ChangelogEntry>` | External commit, tag, or PR URL (optional) |
| `tags` | `<ChangelogEntry>` | Array of short scope tags, e.g. `["Windows", "DPAPI"]` (optional) |
| `collapsible` | `<ChangelogEntry>` | Defaults to `true` (click header row to expand/collapse) |
| `defaultOpen` | `<ChangelogEntry>` | Override initial open state for one entry (optional) |
| `latest` | `<ChangelogEntry>` | Explicit highlight override; defaults automatically to the first entry |
| `defaultOpen` | `<Changelog>` | `"latest"` (default) · `"all"` · `"none"` |
| `initialVisible` | `<Changelog>` | Number of entries visible before showing an older-updates toggle (optional) |
| `framed` | `<Changelog>` | Set `true` to wrap the rail in a single hairline card container (optional) |

---

### 6. Honest AI-graphic & scrappy-build disclaimer (`<SlopTag />`)

Source: `src/components/docs/slop-tag.tsx`. Renders a compact `20px` dashed-border pure-neutral monospace tag (`rounded-sm`) right above an AI-made figure or a scrappy-but-stable script/project block.

**Best for:** Flagging AI-generated SVG/image diagrams or quick lab tools honestly so readers know the work is functional even if unpolished.

```mdx
<SlopTag />
![Diagram](/blog/example/diagram.svg)

<SlopTag kind="work" />
```

| Prop | Component | Options / Notes |
| --- | --- | --- |
| `kind` | `<SlopTag>` | `"image"` (default: `image created by AI · you might find it sloppy`) · `"work"` (`sloppy but stable · you might find it sloppy`) |
| `label` | `<SlopTag>` | Optional custom string override |
| `inline` | `<SlopTag>` | Pass `true` to render inline inside a line instead of as a block row above an image or code fence |

---

## Adding new components to this guide

Whenever you install or build a new component for blogs or notes:

1. Register it in `src/components/docs/mdx.tsx` so it needs no imports in `.mdx`.
2. Add a numbered section here with its source path, when to use it, a copy-paste `.mdx` snippet, and key props.
