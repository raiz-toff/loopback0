# Visual assets, diagrams, posters, and LLM images

Ruleset and standard operating procedure for creating any static visual on `rajkumarneupane.com`: inline vector SVGs, technical diagrams, architectural schematics, standalone posters, social share cards, blog/project covers, and raster LLM or hybrid artwork.

Read [design-system.md](design-system.md) alongside this file. Every visual inherits the site's tokens while inventing its own composition from scratch.

## The owner's choices

Rajkumar decided these on 2026-12-31. Do not change or dilute them without asking him first.

| Date | Choice |
| --- | --- |
| 2026-12-31 | **Architectural drafting aesthetic, zero templates:** Ground visuals in architectural drafting and ISO 128 technical schematic grammar (intentional projection choice, strict line-weight hierarchy, generous negative space). Never build or reuse a layout template, fixed card wrapper, or box-arrow-box boilerplate. Every visual must invent a fresh composition and angle for its subject. |
| 2026-12-31 | **Unified Dec 30 Pure-Neutral tokens:** All new diagrams, covers, posters, and frames use `#FFFFFF` (light) and `#09090B` (dark) neutral bases, concentric small corner radii (`7.2px` / `5.76px` / `4.32px` when shapes have corners), and `Geist Serif` / `Geist Sans` / `Geist Mono`. Retire warm paper `#E8E4DA`, `16px` rounded cards, and diagonal hatch bands on new assets. |
| 2026-12-31 | **Zero prompt-echoing and strict word ceiling:** Never print abstract prompt words ("Secure", "Fast", "Isolated", "Modern", "Architecture") inside an image, and never draw stock cliches (padlocks, shields, glowing brains, clouds). Translate abstract intent into physical structure. Bake `0` words inside raster LLM outputs, cap diagrams at `1` to `3` word identifiers (`<= 7` labeled nodes), and cap posters at a `<= 6`-word headline plus `1` short metadata/URL tag. |
| 2026-12-31 | **Curated colour ramps only:** Keep `85%+` of the canvas in calm neutral ground and monochrome structure. When colour makes the focal mechanism or subject come alive, pick `1` to `2` hues strictly from the owner's two ramps: T568B Conductors (`#D9711F`, `#2B5799`, `#2E7D46`, `#63452E`) and PersonalDesignSystem Note Ramps (Night, Glacier, Leaf, Ember, Saffron light/dark pairs), plus natural matte material tones in physical scenes. Ban random sci-fi neon cyan, magenta, purple, and multi-stop SaaS gradients. |
| 2026-12-31 | **Programmatic SVG default (~90%), matte textless LLM (~10%):** Author schematics, diagrams, elevations, covers, and poster typography in deterministic SVG/code (`sharp` for PNG export). Reserve raster LLM image models strictly for physical or organic forms that vector geometry cannot draw cleanly. |
| 2026-12-31 | **Dual-theme parity:** Inline React SVGs use CSS tokens (`var(--border)`, `var(--foreground)`, `var(--hw-*)`) so one component adapts live. Static SVG/PNG files (covers, MDX images, external posters) compile from one parameterized generator into paired `-light` and `-dark` outputs. |
| 2026-12-31 | **Context-aware branding:** Put zero logo, URL, or conductor-bar watermarks on inline site diagrams (the page chrome already carries the brand). Put a quiet corner `RN` mark + `rajkumarneupane.com` (or `3px` T568B edge bar) on external posters and OG covers. |
| 2026-12-31 | **1-gate visual-first SOP (pick once, then apply light + dark directly):** Never ask Rajkumar to pick from text descriptions alone. Gate 1: render 3 distinct concepts as actual viewable images and show them so he picks visually. Once he picks, do **not** pause at a second approval gate: immediately render paired `-light` (`#FFFFFF`) and `-dark` (`#09090B`) outputs, run the 8-point QC audit yourself, wire them directly into live pages, and show him the dark mode (and light mode) renders. |

---

## Tool routing: pick the right system first

Before drawing anything, check whether an interactive domain system already owns the job:

| Job | Tool to use |
| --- | --- |
| Static network topology with clickable device configs, interfaces, and IPs | Marrow (`<Topology />` compiled from `tools/Marrow` YAML) |
| Step-through packet movement, protocol state changes, ARP/MAC/routing tables, and live IOS CLI proof | `<NetFigure />` ([../.agents/skills/net-figure/SKILL.md](../.agents/skills/net-figure/SKILL.md)) |
| Real handwritten S Pen tablet sheets or study cards | `<HandNote />` ([handwritten-notes.md](handwritten-notes.md)) |
| Quick prose state machine or sequence chart in docs | `<Mermaid />` ([writing-guide.md](writing-guide.md)) |
| Inline SVG architecture/mechanism schematic, cutaway, elevation, standalone poster, social card, blog/project cover, or LLM/hybrid image | **This guide** (plus [../.agents/skills/blog-cover/SKILL.md](../.agents/skills/blog-cover/SKILL.md) for blog cover crop bounds) |

---

## Architectural drafting grammar (why there are no templates)

A pre-baked frame or box-cable-box template makes every image look mass-produced. Keep visual unity through drafting discipline rather than repeated layouts.

### 1. Pick a projection built for the specific idea

Never default to flat rounded rectangles linked by arrows when a stronger spatial view proves the point directly:

- **Orthographic elevation, plan, or cross-section:** Flat 90-degree front, top, or sliced cutaway view. Strongest for boundaries, gates, pinouts, layered stacks, and before/after splits.
- **Axonometric / isometric (2:1 or 30-degree parallel projection):** Parallel lines preserve exact scale without perspective distortion. Strongest for physical assemblies, hypervisor slabs, spatial routing, and multi-layer infrastructure.
- **Single-point architectural perspective:** Converging depth planes along one vanishing axis. Strongest when depth, distance, or scale repetition is the point.
- **80 x 42 pixel metaphor (`.agents/skills/blog-cover/pixel-kit.mjs`):** Deliberate cell-by-cell pixel construction (`15px` cells at `1200 x 630`). Use only when a conceptual fusion or visual pun reads sharper as an icon than as a drafting study.
- **Matte editorial specimen (real photo, annotated screenshot, or textless LLM render):** Use when real UI evidence exists or when an organic/physical object needs diffused studio lighting rather than line art.

Never reuse the same composition, camera angle, and silhouette across two consecutive posts or posters.

### 2. ISO 128 four-tier line hierarchy

Technical drawings explain hierarchy through stroke weight and stroke pattern rather than paragraphs of labels. Separate strokes into four distinct tiers (scaled proportionally to your `viewBox`):

| Tier | Drafting role | Stroke treatment | What it carries |
| --- | --- | --- | --- |
| 1. Cut & Signal | Primary focal mass | `2px` to `4px` solid, full ink or the 1 to 2 focal chromatic hues | Active signal path, physical section cut, or hero mechanism read in the first second |
| 2. Object | Visible elevation | `1px` to `1.5px` solid neutral (`#18181B` / `#FAFAFA` or `--hw-stroke-strong`) | Physical contours, enclosures, active modules, and visible faces |
| 3. Phantom & Hidden | Context & alternate state | `1px` short-dash or chain line (`stroke-dasharray="4 4"` or `"6 6"`) in muted neutral | Unbuilt/adjacent slots, blocked detours, dropped states, or obscured boundaries |
| 4. Construction & Datum | Scaffolding & scale | `0.75px` to `1px` low-opacity hairline, coordinate ticks, or traces exiting off-canvas | Alignment axes, subtle dot/grid fields (`20px` or `32px`), and continuations implying a larger world beyond the frame |

### 3. Computed geometry and negative space

- Compute coordinates through functions, loops, constant arc radii (`A r r`), and uniform bus spacing. Never eyeball irregular hand-typed coordinates that produce crooked gaps or uneven corner bends.
- Leave `60%+` of the canvas as open ground or quiet structural context. One clear focal point beats four competing widgets.

---

## Design system tokens

### Surfaces and neutral tones

| Token role | Light file (`-light`) | Dark file (`-dark`) | Inline React SVG CSS token |
| --- | --- | --- | --- |
| Canvas ground | `#FFFFFF` | `#09090B` | `var(--background)` |
| Elevated / subtle surface | `#FAFAFA` | `#18181B` | `var(--surface)` or `var(--card)` |
| Recessed fill / hardware plate | `#F4F4F5` | `#27272A` | `var(--muted)` or `var(--hw-plate)` |
| Hairline border / construction rule | `#E4E4E7` | `#27272A` | `var(--border)` or `var(--hw-stroke)` |
| Structural object stroke | `#A1A1AA` / `#71717A` | `#52525B` / `#71717A` | `var(--ring)` or `var(--hw-stroke-strong)` |
| Muted metadata ink | `#71717A` | `#A1A1AA` | `var(--muted-foreground)` |
| Primary ink | `#18181B` | `#FAFAFA` | `var(--foreground)` |

When a poster or sheet deliberately uses the site's PCB rail seam (optional, never mandatory on every image), match `<SignalRail>` proportions from `src/components/ui/signal-rail.tsx`: a `1px` solid outer line, a `3px` air gap, an inner `1px` stitched guard trace (`2px` dash / `4px` gap), and `5 x 5 px` square via test-pads at joints.

### Corner radii

Apply radii only where a physical plate, frame, or chip has rounded corners (sharp `0px` architectural cuts and crisp `5 x 5 px` square via nodes are encouraged):

- Outer sheet, cover frame, or card: `7.2px` (`rx="7.2"`)
- Medium internal panel or module: `5.76px` (`rx="5.8"`)
- Small badge, tag, or sub-block: `4.32px` (`rx="4.3"`)
- Micro port, pin, or socket: `0px` to `2.5px`
- Banned: `12px` to `24px` rounded SaaS cards, `rounded-full` pill containers, soft drop shadows.

### Curated chromatic palette and hue cap

Start in monochrome. Introduce colour when it sharpens meaning or gives life to the focal subject, pulling strictly from these approved ramps:

1. **T568B Copper Conductors** (`AGENTS.md`):
   - Orange: `#D9711F`
   - Blue: `#2B5799`
   - Green: `#2E7D46`
   - Brown: `#63452E`
   - Banded pair stripe overlay (only on literal twisted-pair wires): `#F4F4F5` / `#E8E8E8` dashed overlay on the pair colour.
2. **PersonalDesignSystem Semantic Ramp** (`scripts/notes/layout.mjs`, light / dark pairs):
   - Night Blue (primary signal, links, key paths): `#0A71B1` (light) / `#58A9E9` (dark)
   - Glacier Teal (devices, spatial cuts, secondary signal): `#087988` (light) / `#4EB2C2` (dark)
   - Leaf Green (active flow, pass state, verified path): `#048233` (light) / `#4CBC64` (dark)
   - Ember Red-Orange (blocked state, fault, severed/dropped path): `#E04F1A` (light) / `#FC7145` (dark)
   - Saffron Amber (focal callout, caution gate, single memory anchor): `#B67703` (light) / `#F2AF54` (dark)
3. **Subject-owned exceptions:**
   - Marrow Aqua `#19A9B8` (dark shade `#0B7480`) strictly on Marrow visuals.
   - Real-world physical material tones (brushed aluminum, raw steel, matte concrete, warm timber, copper, natural foliage) in photographs, screenshots, or matte LLM renders.

**Hue budget:** Use **1 primary focal hue** (and at most **1 secondary contrast hue**, max 2 chromatic hues total) per visual. The only exceptions are a literal 8-conductor T568B cable bundle/edge bar, the `RN` mark, or an unaltered real screenshot/photo.

**Banned colours and finishes:** Random sci-fi cyan/teal glows, neon purple/magenta/pink, electric lime, multi-stop mesh gradients, outer neon bloom filters, and glossy 3D icon pucks.

### Typography inside visuals

- Poster headlines (`H1` / `H2` display level only): `Geist Serif`, weight `400`, tracking `-0.02em`.
- Diagram node names or short human labels: `Geist Sans`, weight `400` or `500`.
- Silkscreen stamps, interface IDs, ports, dates, commit hashes, URLs: `Geist Mono`, `10px` to `12px`, tabular numerals (`tnum`, `zero`).
- Handwritten annotation (only for one callout + `HandwrittenArrow` on a real screenshot or photo): `Caveat`.
- Never use tracked-out ALL-CAPS marketing eyebrows (`"MODERN INFRASTRUCTURE"`, `"KEY BENEFITS"`). Short real hardware/protocol tokens (`568B`, `SW-01`, `VLAN 10`, `eth0`) are technical stamps, not marketing copy.

---

## Anti-word-vomit and prompt-translation gate

Agents fail at visual design in two predictable ways: cramming slide-deck prose onto the canvas, and parroting the user's prompt adjectives as literal text labels. Both are blocked by hard rules.

### 1. Zero-Echo Rule

Never print abstract intent words from the prompt inside the visual, and never draw stock icons for them:

- **Banned echo words on canvas:** `"Secure"`, `"Security"`, `"Fast"`, `"Speed"`, `"Isolated"`, `"Scalable"`, `"Clean"`, `"Modern"`, `"Reliable"`, `"Architecture"`, `"Overview"`, `"Workflow"`, `"System"`.
- **Banned visual cliches:** Padlocks, shields, glowing brains, clouds for the internet, binary rain, circuit-board wallpaper, rocket ships, bullseyes, lightbulbs, stock laptops, hooded hackers, glowing dot-matrix globes.

### 2. Show, don't label: translate adjectives into physical mechanisms

Before sketching, convert every abstract adjective into a concrete spatial state, cut, or contrast:

| If the brief asks for... | Do NOT write the word or draw a cliche | Translate into physical/drafting structure |
| --- | --- | --- |
| "Secure" / "Gated" / "Zero-trust" | Padlock icon or box labeled `SECURE LAYER` | Sectioned wall cut (`2.5px` solid) with an open mechanical relay/gate contact breaking the path, or untrusted phantom traces terminating cleanly against an air gap while one narrow inspected trace passes through |
| "Fast" / "Direct" / "Low-latency" | Lightning bolt or `"FAST PATH"` badge | One straight heavy signal trace cutting directly across the sheet, bypassing a faded multi-hop phantom detour |
| "Isolated" / "Sandboxed" | Shield or `"ISOLATED"` stamp | Nested orthographic enclosure with zero shared traces crossing its perimeter cut line |
| "Bottleneck" / "Failure" / "Dropped" | Red warning triangle or `"ERROR"` banner | Eight parallel input lanes necking into one narrow pin, or a trace severed cleanly at a hollow terminal pad |
| "Single binary" / "Unified" | Puzzle pieces or `"ALL-IN-ONE"` text | One compact solid module branching with constant-radius bends into clean parallel output lanes |

### 3. Hard word-count ceilings

Count every word rendered on the canvas. If a draft exceeds its ceiling, delete words and let geometry carry the load:

| Asset type | Maximum words allowed on canvas | Rules |
| --- | --- | --- |
| Raster LLM generated image | **0 words** | 100% blank, unlabeled surfaces. If a word or stamp is required, composite crisp SVG typography over the raster output via `sharp`. |
| Inline SVG diagram / schematic | **1 to 3 words per label, <= 7 labels total** | Real identifiers only (`R1`, `eth0`, `568A`, `Wait gate`, `Polkit`). Zero sentences, zero paragraphs, zero decorative CLI prompts. |
| Blog or project cover (`1200 x 630`) | **0 to 2 words** | Never print the full post title (the page header and social card already show it). Zero text or one short name/stamp works best. |
| Standalone poster / announcement card | **<= 6-word headline + 1 short meta/URL line** | One crisp `Geist Serif` headline plus one `Geist Mono` corner tag (`rajkumarneupane.com`, date, or version). Zero body paragraphs or bullet lists. |

---

## Rendering engines and LLM image protocol

### 1. Deterministic SVG and `sharp` (~90% of visuals)

Use code-authored SVG for every schematic, orthographic elevation, isometric model, mechanism cover, and poster layout:

- **Inline site diagrams:** Build as a clean `.tsx` SVG component (or paired static `-light.svg` / `-dark.svg` when embedded from MDX/public) with `viewBox`, `role="img"`, and a factual `aria-label`. Use CSS tokens (`var(--background)`, `var(--foreground)`, `var(--border)`, `var(--hw-*)`) so theme switching is instant.
- **Static covers and posters:** Write one parameterized Node `.mjs` generator (`draw(theme)`) that emits both `light` (`#FFFFFF`) and `dark` (`#09090B`) SVG strings from the exact same coordinate math, and rasterize to PNG via `sharp` (`density: 144` or `2x` target dimensions, `compressionLevel: 9`).

### 2. Raster LLM image generation (~10% of visuals)

Invoke an image generation model (`image-generator`) **only** when the chosen concept depicts a physical object, material study, or spatial scene that pure vector paths cannot represent cleanly.

Diffusion models hallucinate fake blueprint gibberish and neon sci-fi glow whenever prompts mention `"blueprint"`, `"diagram"`, `"schematic"`, `"poster"`, or `"cyber"`. Follow this exact prompt protocol:

1. **Prompt structure:**
   `[Concrete Physical Subject & Projection] + [Matte Architectural Scale Model or Editorial Studio Photography] + [Flat Neutral #FFFFFF or #09090B Ground + 1-2 Specific Curated Material/Accent Colours] + [Soft Diffused Overcast Studio Lighting, Crisp Shadows, Generous Negative Space] + [Blank Unlabeled Surfaces, Zero Typography, No Text, No Letters, No Numbers, No Signage, No Watermarks]`
2. **Forbidden words in LLM prompts:** Never include `"blueprint"`, `"schematic"`, `"diagram"`, `"infographic"`, `"poster"`, `"UI"`, `"labeled"`, `"technical notes"`, `"futuristic"`, `"sci-fi"`, `"cyber"`, `"neon"`, or abstract adjectives (`"secure"`, `"scalable"`).
3. **Post-generation inspection and compositing:**
   - View the raw image at 100% zoom. Reject or clean any hallucinated characters, garbled markings, or glossy 3D clip-art artifacts.
   - Strip or crop out any model corner watermark badge (never publish a raw corner sparkle/watermark into `public/`).
   - If the piece is a poster or cover needing a headline, `RN` mark, or `7.2px` border seam, composite those elements cleanly in SVG over the image via `sharp`.

---

## Canvas presets and context-aware branding

| Deliverable | Dimensions / `viewBox` | Safe zone | Brand signature rule |
| --- | --- | --- | --- |
| Inline site diagram / figure | Responsive `viewBox` (`640` to `1300` wide, height fit to art) | `>= 5%` outer breathing margin (unless traces intentionally bleed off-canvas) | **None.** Zero `RN` mark, zero URL, zero T568B edge bar. The page header and footer already carry the brand. |
| OG / Blog / Project cover | `1200 x 630` PNG (`-light` & `-dark` pair when theme-aware) | Keep focal subject inside central `85%` (`2:1` post header trims ~15 px top/bottom; blog list crops to `~94 x 52 px`) | One quiet brand anchor: small corner `RN` mark, `3px` T568B edge bar, `5 x 7` pixel display token, or one `Caveat` note on a real screenshot. Always write to a **new filename** so 31-day image cache and social card caches do not serve stale art. |
| Social landscape poster | `1600 x 900` PNG (`-light` & `-dark`) | `64px` inset margin | Quiet corner `RN` mark + `rajkumarneupane.com` in `Geist Mono` (or `3px` T568B edge bar). |
| Square poster | `1200 x 1200` PNG (`-light` & `-dark`) | `64px` inset margin | Quiet corner `RN` mark + `rajkumarneupane.com` in `Geist Mono`. |
| Portrait poster | `1080 x 1350` PNG (`-light` & `-dark`) | `64px` inset margin | Quiet corner `RN` mark + `rajkumarneupane.com` in `Geist Mono`. |

Follow the branding rule in `AGENTS.md`: offer branding when an unbranded spot could carry it, and never double-stamp logos inside pages that already sit inside the site's chrome.

---

## Standard operating procedure (1-gate image-first workflow)

Follow these four steps in order on every visual request. Never ask the owner to judge or choose concepts from text descriptions alone: render real images at Gate 1, then apply directly after he picks.

### Step 1: Take stock and extract physical nouns

1. Read the post, section, or poster brief. Check what real material already exists (hardware photos, real UI screenshots, Marrow topologies). Real evidence beats synthetic art whenever it shows the point clearly.
2. Write down 12 to 15 concrete nouns, verbs, and physical constraints from the subject.
3. Strip every abstract adjective from the user's request and translate it into a physical state, cut, or mechanism using the translation gate above.

### Step 2: Gate 1: Render 3 distinct visual concepts and ask visually (stop and wait)

Design and **render 3 distinct visual drafts** (`private/visual-proofs/<slug>/`, plus copies in the conversation artifact directory when presenting in chat):

- Each draft must use a **different visual idea and projection** (for example: one orthographic cutaway SVG, one 2:1 axonometric physical study SVG, one tight annotated real screenshot or matte object study).
- Render actual viewable images for all 3 drafts, filtering out any cliche, box-arrow-box flowchart, or prompt-echo label before rendering.
- Present all 3 rendered images directly to Rajkumar with one short caption line each and ask which direction to take.
- **Stop and wait** for Rajkumar to pick one (or combine/redirect).

### Step 3: Refine the winner in paired light + dark themes and run 8-point QC

Once Rajkumar picks from Gate 1, do **not** stop for a second gate:

1. Refine the chosen concept in full-resolution paired `-light` (`#FFFFFF`) and `-dark` (`#09090B`) outputs (or live CSS-token React SVG for inline diagrams) plus `300px`-wide mobile thumbnail checks.
2. Verify every item of the **8-point QC audit** yourself on the rendered `-light`, `-dark`, and `300px` images:
   1. **2-second `300px` squint test:** At `300px` wide, is the single focal mechanism or object unmistakable in two seconds?
   2. **Zero-echo and word ceiling:** Count every word on the canvas. Zero prompt adjectives? Within the hard word budget (`0` baked in LLM, `<= 3` words x `<= 7` nodes in diagrams, `<= 2` words on covers, `<= 6`-word headline + `1` meta line on posters)?
   3. **Anti-template check:** Does the layout copy a fixed border card or repeat the composition of the previous cover/diagram? If yes, re-compose it.
   4. **ISO 128 line hierarchy:** Do signal/cut lines, object lines, dashed phantom lines, and faint construction/datum lines separate cleanly without fighting at the same weight?
   5. **Token fidelity:** Pure-neutral `#FFFFFF` / `#09090B` base? Radii strictly on `7.2px / 5.76px / 4.32px` (or sharp `0px`)? Typography in `Geist Serif` / `Geist Sans` / `Geist Mono`?
   6. **Curated colour cap:** At most 1 to 2 chromatic hues from the T568B or PersonalDesignSystem ramps? Zero neon sci-fi glow or multi-stop gradients?
   7. **Theme parity and clean pixels:** Both `-light` and `-dark` (or live CSS-token light/dark) legible with zero invisible strokes, zero diffusion gibberish, zero corner model watermarks, and zero private IPs or personal data?
   8. **File budget:** Dimensions and byte size within `scripts/optimize-images.mjs` limits (`<= 1920px` max edge for blog/covers, `<= 2560px` elsewhere, `<= 3 MB`).

### Step 4: Apply directly and show dark mode

Wire the paired `-light` and `-dark` assets directly into the live pages (cleaning up any temporary `/demo-lab` preview files), run `images:optimize -- --check` and type/lint checks, and **show the rendered dark mode (and light mode) images directly** to Rajkumar in your reply so he can inspect them immediately.
