# Blog writing

Rules for every post under `content/blog/<slug>/index.mdx`. Read this file before scaffolding, editing, or reviewing any blog post. Also apply the hard rules in [human-writing.md](human-writing.md) and the MDX toolbox in [writing-guide.md](writing-guide.md) when components are needed.

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-12-31 | Rajkumar writes blog posts himself. Never ghostwrite a post from a topic prompt or inflate his raw notes into an AI essay. |
| 2026-12-31 | Even 1 or 2 lines is a complete, valid blog post. Never pad a short post into a full-blown thesis with invented sections, headings, background theory, bullet lists, or moral takeaways. |
| 2026-12-31 | Titles and headings must sound like a person naming a note, never an AI copywriter: ban `X: Y` colon-subtitles, YouTube/Medium stat-stack brags, SEO superlatives ("Ultimate", "Complete"), and full-sentence Substack mini-thesis `##` headings. |
| 2026-12-28 | Preserve Rajkumar's exact voice when editing his draft: fix only typos, spelling, and broken grammar. Keep his cadence, bluntness, parentheticals `( ... )`, and length. |

## Owner's personal hard rules

- **Write it myself first:** Every blog post starts from Rajkumar's own words (even if it is only 1 or 2 rough lines). If no draft is provided yet, scaffold `content/blog/<slug>/index.mdx` with `draft: true` and wait for his lines instead of generating body text.
- *(Ready for any extra hard rule Rajkumar adds next.)*

---

## 1. Length proportionality (no thesis inflation)

A post is done as soon as it says what happened or what worked. Match structure strictly to actual length:

| Post size | Rules |
| --- | --- |
| **1 to 6 sentences (micro-post / quick note)** | **No `##` or `###` headings.** No boldface "key takeaways". No bullet-list padding. No throat-clearing setup and no recap ending. Frontmatter + the 1 to 6 sentences (plus an optional code block, screenshot, `<HandNote>`, or `<SlopTag />` above any AI-made graphic or scrappy build). |
| **2 to 5 short paragraphs** | Still no headings unless two parts cover genuinely separate steps or topics. Let plain paragraphs carry it. |
| **Long-form write-up or how-to (300+ words)** | Add sentence-case `##` headings only where a reader actually needs a jump point. Never invent headings to hit a template. |

Never add:
- Textbook definitions ("Before we begin, what is BGP?")
- Backstory Rajkumar did not write
- Symmetrical contrast setups ("It wasn't X. It was Y.")
- Forced lessons at the end ("That day taught me that...")

## 2. How an agent helps on a blog post

1. **Scaffolding a new post (no draft yet):**
   - Create `content/blog/<slug>/index.mdx` with `draft: true` and frontmatter only.
   - Do **not** invent body paragraphs. Ask Rajkumar to paste or type his raw lines.
2. **Cleaning Rajkumar's draft (1 line or 50 lines):**
   - Keep his word count roughly 1:1. Two raw lines become two clean lines.
   - Fix only typos, spelling, broken grammar, straight quotes/apostrophes (`"` and `'`), and MDX links/fences.
   - Keep his spoken rhythm, understatement, and parentheticals `( ... )` (grammatically removable, 1 to 2 per paragraph max).
   - Strip any accidental AI-slop tells (em dashes `—`, double hyphens `--`, watchlist buzzwords from [human-writing.md](human-writing.md), or trailing `-ing` filler).
3. **Auditing an existing post:**
   - Flag specific lines that sound padded, repetitive, or AI-generated, quote them, and suggest the cut rather than rewriting the whole post into generic polish.

## 3. Title & heading choosing SOP (zero AI headlines)

A clean body still looks AI-generated on `/blog` if the post `title:` (or its `##` subheadings) reads like Medium, LinkedIn, or ChatGPT. Choose every title and heading using these rules:

### A. Post `title:` rules (the `/blog` list row)

1. **No colon-subtitles (`X: Y`):**
   - Never name a post `[Tool]: [Pitch]`, `[Gerund]: [Subtitle]`, or `[Hook]: [What Happened]`.
   - Move the explanation into `description:` and keep `title:` to one plain phrase (`2` to `7` words).
   - Bad: `"GiveItAccess: A Secret Broker for AI Agents"` -> Good: `"GiveItAccess"` or `"Why I built GiveItAccess"`
   - Bad: `"Passing the CCST Networking Exam: My First Vendor Certification"` -> Good: `"Passing the CCST Networking exam"`
   - Bad: `"Where It All Started: Fixing Dead Motherboards in Kathmandu"` -> Good: `"Fixing dead motherboards in Kathmandu"`
2. **No stat-stack or clickbait brags:**
   - Never cram 2 to 3 metrics or framework counts into the title like a YouTube thumbnail. Keep numbers inside the post body.
   - Bad: `"Passing the CCNA 200-301: 19 Days, 10 Hours a Day, and 300+ Labs"` -> Good: `"Passing the CCNA"`
   - Bad: `"I Rebuilt My Portfolio 12 Times Across 6 Frameworks"` -> Good: `"PortFoolio"` or `"Wasting a year rebuilding my portfolio"`
3. **No SEO superlatives or packaging words:**
   - Ban `"Ultimate"`, `"Complete"`, `"Comprehensive"`, `"Definitive"`, `"Quick-Revision"`, `"Deep Dive"`, `"Journey"`, `"Mastering"`, `"Guide to"`, `"Everything You Need to Know"`.
   - Bad: `"CCNA Ultimate Quick-Revision Cheat Sheet"` -> Good: `"CCNA cheat sheet"`
4. **Plain casing (sentence case or proper noun):**
   - Write titles the way a person names a note in Obsidian: sentence case (`"Fixing dead motherboards in Kathmandu"`, `"CDP on non-Cisco devices"`) or the literal proper noun (`"GiveItAccess"`, `"Passing the CCNA"`). Do not Title-Case Every Preposition And Minor Word like a press release.

### B. Body `##` / `###` subheading rules (when headings exist at all)

1. **Default to zero headings:**
   - Any post under ~300 words (or 1 to 6 paragraphs telling one continuous story) gets **zero `##` headings**. Let paragraph breaks carry the pacing.
2. **Plain 2 to 5 word literal labels only (on 300+ word multi-part posts):**
   - When a longer piece genuinely covers separate parts that a reader jumps between, name the part literally in sentence case (`## Hardware`, `## What went wrong`, `## Two remotes`, `## Run the script`).
   - **Ban Substack/Medium mini-thesis headings:** Never write 8-to-12-word full-sentence argument or cliffhanger headings (`"Why I ditched slow studying for a hard 30-day deadline"`, `"Prying open my first customer laptop was terrifying"`, `"Reading PDF schematics changed how I troubleshoot everything"`).
   - **Ban contrastive headings:** Never write `"X by habit, not by design"` or `"Not X, but Y"` in a heading.
   - **Ban gerund-led and marketing headings:** Never open a heading with `"Understanding"`, `"Exploring"`, `"Navigating"`, `"Why This Saves You Time"`, or `"Key Takeaways"`.

### C. The 3-question Obsidian test (run on every title & heading)

Before locking a title or `##` heading, check:
1. **Does it have a colon?** Delete the colon; keep only the subject in `title:` and move the rest to `description:`.
2. **Does it pitch, brag, or sound like a YouTube/Medium headline?** Strip superlatives and stat stacks until only the plain topic remains.
3. **Would Rajkumar actually type this as an Obsidian filename or section label?** If it is longer than ~6-7 words or sounds rehearsed, cut it in half.

## 4. Frontmatter and the one-intro rule

The `/blog/[slug]` layout already prints `title` (as `H1`) and `description` right under it.

- Never put an `# H1` in the body.
- Never open the body by repeating `description`.
- **On a 1 to 2 line micro-post:** keep `description` to one short plain phrase stating the subject or context (feeds `/blog` rows, RSS, SEO, and OpenGraph), and let the body hold the actual line, observation, or command without repeating it.
- Keep `draft: true` until Rajkumar explicitly asks to publish it (`draft: false`).

```mdx
---
title: "Short plain title"
date: 2026-12-31
description: "One plain line of context that the body does not repeat."
tags:
  - Networking
draft: true
---

Your 1 or 2 lines go right here. No heading, no warm-up, no conclusion.
```

## 5. Quick pre-publish check

Before marking a post ready (`draft: false`), check:

1. **Human-authored:** Every claim, reaction, and sentence came from Rajkumar, not agent filler.
2. **Title & headings pass Section 3:** No `X: Y` colon-subtitle in `title:`, no stat-stack clickbait, no SEO superlatives (`"Ultimate"`, `"Journey"`), sentence case, and zero Substack mini-thesis `##` headings.
3. **No bloat:** Any sentence that could be deleted without losing a fact or Rajkumar's voice is cut. Short posts have zero `##` headings.
4. **No repeat intro:** Line 1 of the body does not restate `description`.
5. **Clean mechanics:** Zero em dashes (`—`), zero double hyphens (`--`), straight quotes/apostrophes only, no watchlist words from [human-writing.md](human-writing.md), and valid internal links.
