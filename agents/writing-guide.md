# Writing guide & MDX components

Personal reference of reusable interactive and visual components available when writing blog posts (`content/blog/`), lab guides (`content/docs/labs/`, `content/docs/ccna-labs/`), and notes. Every component below is registered in `src/components/docs/mdx.tsx` and works directly in `.mdx` files with no imports.

> Before finalizing any prose, run every draft through [human-writing.md](human-writing.md) (Sections 1 to 10, including the Final QC procedure).

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-12-11 | Keep a single writing guide listing cool reusable MDX components so they are easy to remember and drop into future blogs and notes. |
| 2026-12-11 | Use T568B brand colours (`#D9711F` orange, `#2E7D46` green, `#2B5799` blue) when colouring annotations like `<Mark>` instead of default bright yellows. |

---

## Component toolbox

### 1. Hand-drawn text annotations (`<MarkerText>` & `<Mark>`)

Source: `src/components/kokonutui/marker-text.tsx` (Kokonut UI). Draws animated hand-sketched highlights, underlines, circles, boxes, or strikethroughs when scrolled into view.

**Best for:** Pulling the reader's eye to one key metric, mistake, or turning point in a blog post or personal note. Use sparingly (1–2 per post).

```mdx
<MarkerText>
  I studied 19 days straight, completed{" "}
  <Mark type="highlight" color="#D9711F">300+ lab topologies</Mark>, and passed
  the <Mark type="circle" color="#2E7D46">CCNA</Mark> on the first attempt.
</MarkerText>
```

| Prop | Component | Options / Notes |
| --- | --- | --- |
| `type` | `<Mark>` | `"highlight"` · `"underline"` · `"circle"` · `"box"` · `"strike"` |
| `color` | `<Mark>` | Any CSS colour (`#D9711F` orange, `#2E7D46` green, `#2B5799` blue) |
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

## Adding new components to this guide

Whenever you install or build a new component for blogs or notes:

1. Register it in `src/components/docs/mdx.tsx` so it needs no imports in `.mdx`.
2. Add a numbered section here with its source path, when to use it, a copy-paste `.mdx` snippet, and key props.
