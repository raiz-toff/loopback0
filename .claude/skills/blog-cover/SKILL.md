---
name: blog-cover
description: Design the cover image (and link-preview picture) for a blog post or project on rajkumarneupane.com. Use when the user asks for a cover, header image, hero image, thumbnail, OG or share image, or "a picture for this post/project", or when a new post or project has no cover. Picks the medium from the post's context (real screenshot, real photo, pixel art, mechanism diagram) instead of reusing one template.
---

# blog-cover

> Read [`agents/visual-assets.md`](../../../agents/visual-assets.md) alongside this skill. As of 2026-12-31, all new covers unify on the Dec 30 Pure-Neutral surfaces (`#FFFFFF` light and `#09090B` dark, exported as paired `-light` and `-dark` files when theme-aware), concentric small radii (`7.2px` / `5.76px` / `4.32px`), ISO 128 architectural drafting hierarchy, curated T568B + PersonalDesignSystem focal hues, and the 1-gate visual shootout workflow (pick once at Gate 1, then render `-light` + `-dark`, run 8-point QC, apply directly, and show the dark mode renders).

A cover is one idea about the post, shown so it reads at link-preview size. It is
not a summary and not a diagram of how the thing works: that belongs in the body.

The medium adapts to the post. The brand holds it together through a few anchors
and strict colour discipline, not through one look.

Supporting files in this folder (not published on the site):
- `research.md`: what the research says, with sources, and the mistakes that made
  earlier covers look generic. Read it before your first cover.
- `pixel-kit.mjs` + `render.mjs`: the pixel medium (grid drawing, PNG export).
- `examples/`: kit usage only. Never reuse an example's design.

## 1. Read the post and take stock

- Read the title, the description, the opening section and the result.
- Name the post type: how-to / lab guide, project or build log, personal story,
  concept explainer, reference / cheat sheet.
- List the real material that exists: screenshots in the post folder, photos of the
  hardware, Marrow topologies, recordings. Real material beats any drawing.

## 2. Find the idea (before any layout)

1. Write a word list of 12 to 15 words from the post's own text: nouns, verbs,
   the name, the result, the problem.
2. Write three concepts, one sentence each, each with a different technique:
   - **Fusion**: two words from the list merged into one object (bone + fibre core).
   - **Pun or literal idiom**: a phrase from the post drawn literally.
   - **Transformation**: a before state turning into the after state.
   - **The real thing plus one note**: a real screenshot or photo with one handwritten
     note pointing at the one detail that matters.
3. Drop any concept that uses a cliché: padlock or shield for security, globe for the
   internet, cloud icon, binary rain, glowing mesh of dots, circuit-board texture,
   hooded hacker, generic server rack, stock laptop.
4. The concept must point at the title or the opening line, so a reader links the
   picture to the post in a second.

## 3. Choose the medium from the context

| Context | Medium | Status |
|---|---|---|
| How-to or lab whose result shows on a screen (EVE-NG, Proxmox, GitLab, a dashboard) | **Annotated real screenshot**: one crop of the real UI, one handwritten note | Adopted |
| Hardware, homelab, physical setup, personal story, and a real photo exists | **Real photo**: one subject, cropped tight; dither only if it looks professional | Explore: mock first |
| A tool or project with its own brand (Marrow, tunit), a concept, or no real visual | **Architectural / schematic SVG** (`agents/visual-assets.md`) or **Pixel art** on the 80 x 42 grid (`pixel-kit.mjs`) | Adopted |
| Physical object or spatial model that vector cannot draw cleanly | **Matte editorial LLM specimen** (strictly textless, blank unlabeled surfaces; see `agents/visual-assets.md`) | Gate 1 + mock first |
| An architecture post where the mechanism IS the headline | **Orthographic or axonometric mechanism study**: 2 or 3 parts, strict line-weight hierarchy, 0 to 2 words | Adopted, bespoke per post |
| Opinion or essay | Type cover | Not designed yet: do not use |

Pick the medium that carries the chosen concept best. Two posts in a row with the same
medium is fine; two covers with the same composition is not.

## 4. Rules for every medium

- **Size**: 1200 x 630 PNG. Keep the focal object inside the central 87%.
- **Crops**: the blog post header shows covers at 2:1 (`object-cover`), cutting
  about 15 px off the top and bottom; list thumbnails are about 94 x 52 px. On the
  pixel grid that means nothing important in row 0 or row 41: start lettering at
  row 5 and use a 3-row stripe (`k.stripe(g, 3)`).
- **New file name for a new cover** (e.g. `marrow-bottle.png`, not the old name):
  the image optimiser caches by URL for 31 days and social sites cache link
  previews by URL, so an overwritten file keeps showing the old image.
- **One focal point.** If two things compete, delete one. Never reuse a previous cover's layout or box-cable-box template.
- **Pure-Neutral ground + curated focal colour**: pair `-light.png` (`#FFFFFF` base, `#18181B` ink, `#E4E4E7` construction lines) and `-dark.png` (`#09090B` base, `#FAFAFA` ink, `#27272A` construction lines) from one parameterized generator (`cover` + `coverDark`). Put full colour on the hero focal mechanism only (`1` to `2` hues max from T568B Conductors or PersonalDesignSystem Ramps, `#19A9B8` aqua only for Marrow, or a real screenshot's own colours). Never use warm paper `#E8E4DA` on new covers, and never use sci-fi neon glows or multi-stop gradients.
- **One visual language per cover.** Do not mix pixel shapes, vector boxes,
  screenshots and handwriting in one frame. The one allowed mix: a real screenshot or
  photo plus one Caveat note.
- **At least one quiet brand anchor**: a `3px` T568B stripe along the edge, a small corner RN mark,
  one short token in the 5 x 7 block lettering, or a Caveat handwritten note on a real screenshot.
- **Text (`0` to `2` words max)**: zero words or at most one short name/token. Never print prompt adjectives (`"Secure"`, `"Fast"`, `"Architecture"`), never bake text in a raster LLM model, never repeat the full post title (the page and the link card already show it), and never use CLI prompts or commands as decoration.

## 5. Mock, then build

1. Never ask the user to choose from text descriptions alone. Render all three concepts as actual visual drafts (`private/visual-proofs/<slug>/`), each at full width (`1200 x 630`) and at `300 px`, and show the rendered images directly so the user picks visually.
2. Once the user picks one, do **not** pause at a second approval gate: refine paired `-light` and `-dark` outputs, run the 8-point QC audit in `agents/visual-assets.md`, apply them directly to the live pages, and show the dark mode renders in your reply.
3. Build it:
   - Pixel: write `draw(kit)` in a `.mjs` file and run
     `node .claude/skills/blog-cover/render.mjs <cover.mjs> public/blog/covers/<slug>.png`.
     Keep the cover source next to the post's other sources if it may change later.
   - Screenshot or photo: crop the real image, add the note with the Caveat font and
     `HandwrittenArrow` style, export at 1200 x 630.
4. Set `cover:` in the post frontmatter. Project overviews reuse the same file.

## 6. Check before showing

- Look at the 300 px preview (`render.mjs` writes `<name>.preview.png`). Can you tell
  what the hero is in two seconds?
- Count the focal points (one) and the chromatic focal hues besides neutral ground and ink (one to two at most, except literal 8-pin T568B bundles).
- Ask: could this cover belong to any other site? If yes, it is not done.
- Run `npm run images:optimize -- --check`.
