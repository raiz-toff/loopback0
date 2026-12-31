# Human writing rules

Mandatory writing and editing standard for every piece of prose in this repository: blog posts, stories, READMEs, project overviews, notes, and UI copy. Every draft must pass Section 10 (Final QC procedure) before handoff.

Source: adapted from [r/PromptEngineering: How we get AI to write like a human](https://www.reddit.com/r/PromptEngineering/comments/1vq3f5x/how_we_get_ai_to_write_like_a_human_after/).

## The owner's choices

Rajkumar decided these. Do not change them without asking him.

| Date | Choice |
| --- | --- |
| 2026-12-15 | Every piece of writing must go through this 10-part human-writing ruleset and final QC check before delivery. |
| 2026-12-15 | Never leak backstage or internal process chatter into public pages, READMEs, docs, or UI copy. Report cleanup steps (sanitizing, redacting, noindex/robots.txt, backdating, deduplicating, asset optimization) in chat to the owner, never on the site or repo itself. |
| 2026-12-15 | Never use ASCII art diagrams inside fenced `text` code blocks. Use Mermaid (` ```mermaid `), a theme-adaptive SVG, or a real figure component instead. |
| 2026-12-25 | Changelogs must be collapsible (`<Changelog>` / `<ChangelogEntry>`) and written in clean, short language: no backstory paragraphs inside entries, and one short, plain sentence per bullet stating only what changed. |
| 2026-12-28 | When Rajkumar supplies his own human-written draft ("this is my writing"), preserve his voice strictly: fix only typos, spelling, and broken grammar; do NOT rewrite sentences, reorder ideas, smooth out his rhythm, remove his dashes, add facts/buzzwords/context he did not write, or introduce symmetrical "X led to Y, and A led to B" sentence structures. |

---

## 1. Hard rules (never, in any content type)

- No em dashes (`—`). Use a period, comma, colon, or parentheses.
- No double hyphens (`--`). Same fix.
- Straight quotes and apostrophes only (`"..."` and `'...'`, not curly quotes). Smart quotes pasted into a CMS or plain-text platform are a "generated then pasted" artifact. Convert them before delivery.
- Never invent data. No made-up statistics, dollar figures, percentages, or timelines. If you need a concrete detail and do not have a sourced one, use a general observation.
- Never invent anecdotes. No manufactured first-person stories ("Last week a customer called us about..."), fictional scenarios, or composite examples presented as real. Brand-experience moments must come from real documents, client input, or the source transcript.
- No chatbot artifacts. Never include lines like "I hope this helps!", "Certainly!", "Let me know if you'd like me to expand", "As of my last training update...", or "Great question!" in deliverable copy.
- No backstage or process chatter. Never narrate internal preparation, cleanup, or instructions the owner gave you inside public copy, READMEs, footers, captions, or UI labels. Do not write lines like "Sanitized archive", "Blocked from search indexing", "noindex/robots.txt added", "Sensitive information removed", "Backdated commits", or "Deduplicated". Do the work silently and report what you did to the owner in chat, not to visitors on the site.

## 2. Banned sentence structures

- Contrastive reframing ("it's not X, it's Y"): kill every variation ("This isn't just a tool, it's a paradigm shift", "The goal isn't to replace X, but to augment it", "Not the flashy kind. The quiet kind."). State the actual point. Keep a contrast only if it corrects a real misconception a reader holds.
- Negative parallelism: cut "Not only... but also..." and "You don't need X. You need Y."
- Rule-of-three padding: do not force ideas into triplets ("innovation, inspiration, and insights"). Use the actual number of items the content has.
- Copula avoidance: do not dodge "is/are" with "serves as", "stands as", "marks", "represents", "boasts", "features", or "offers". Just say "is".
- Superficial "-ing" tails: cut present participles bolted onto sentences to fake depth ("...reflecting our ongoing commitment", "...highlighting the importance of", "...ensuring seamless workflows"). Cut the tail or write a real sentence.
- False ranges: avoid "From X to Y" where X and Y are not on the same scale. Name the actual items.
- Elegant variation (synonym cycling): do not rotate synonyms just to avoid repeating a word. Real people repeat words.
- Rhetorical questions as transitions: cut mid-prose glue like "So what does this mean for you?", "Why does this matter?", or "The question is: how?". Legitimate Q&A headings that a searcher would actually type, followed by a direct answer, are fine.

## 3. Banned and watchlist vocabulary

Apply the frequency rule in Section 10 (if any single watchlist word appears twice, or three different watchlist words appear in one section, rewrite that section).

- Classic AI vocabulary: delve, tapestry, testament, underscore (verb), intricate, intricacies, pivotal, crucial, vital, foster/fostering, cultivate, garner, showcase, highlight (verb), enhance, elevate, empower, harness, holistic, robust, seamless/seamlessly, effortlessly, streamline, supercharge, unlock, boast, vibrant, landscape (abstract), realm, interplay, enduring, evolving, utilize (use "use").
- Inflated significance: stands/serves as a testament, plays a vital/crucial/pivotal role, marks/represents a shift, key turning point, underscores its importance, reflects broader trends, setting the stage for, indelible mark, deeply rooted, focal point, symbolizing its enduring/lasting.
- Promotional or ad-copy tone: groundbreaking, renowned, breathtaking, stunning, must-visit, nestled, in the heart of, natural beauty, rich (figurative), profound, world-class, best-in-class, cutting-edge, innovative solutions.
- Corporate-speak: synergy, stakeholders, mission-critical, actionable insights, value-add, move the needle, circle back.
- Motivational-poster: your journey, embrace the change, level up, unlock your potential.
- Vague attributions (banned): "Industry experts agree", "Observers have cited", "Some critics argue", "several sources". Name the source or cut the claim.
- Empty intensifiers: very, truly, incredibly, undeniably, remarkably. Prefer a concrete specific over any adjective.

## 4. Banned phrases

Openers and transitions:
- "In today's digital age" / "in today's [anything]" / "in a world where..."
- "the [X] landscape" ("the AI landscape", "the marketing landscape")
- Paragraph-opening transitional adverbs as a habit: "Moreover", "Furthermore", "Additionally", "That said", "That being said". One is fine in a long piece; a pattern is a tell.
- "Let's" openers: "Let's break it down", "Let's dive in", "Let's explore".
- "Here's the thing"
- Starting a social post with "I've been thinking about..." / "I recently noticed..."
- "Thrilled to share", "Proud to announce", "Excited to announce"

Mid-copy filler:
- "leverage the power of", "dive deep into" / "deep dive", "unlock the potential"
- "it's crucial to" / "it's essential to" / "it is important to note that" (cut entirely)
- "navigating the complex [anything]" / "navigating [anything]"
- "look no further"
- "whether you're a [X] or a [Y]" audience-hedging constructions
- Wordy swaps: "due to the fact that" -> because; "in order to" -> to; "at this point in time" -> now; "in the event that" -> if; "has the ability to" -> can
- Hedging stacks: "could potentially possibly", "might arguably". One hedge max, only when uncertainty is real.

Social-media cliches:
- "let that sink in", "read that again", "I'll say it louder for the people in the back"
- "hot take", "unpopular opinion" (unless literally spoken), "spoiler alert"
- "at the end of the day", "the secret is", "game-changer"
- "stop doing X and start doing Y", "if you're not doing X, you're falling behind"
- Manufactured urgency or drama: "my inbox exploded", "everything changed"
- Adversarial framing that positions the reader as failing or behind

## 5. Title and heading tells (frontmatter `title:` and `H2`/`H3`s)

Apply these rules to **every** page/post `title:` as well as body `H2`/`H3` subheadings:

- **No colon-subtitle formula (`X: Y`):** Ban `[Tool]: [Tagline]`, `[Gerund Phrase]: [Subtitle]`, and `[Dramatic Hook]: [What Happened]` (e.g., `"GiveItAccess: A Secret Broker for AI Agents"`, `"Passing the CCST Exam: My First Vendor Certification"`, `"Where It All Started: Fixing Dead Motherboards"`). Put the subject in `title:` as one plain phrase (`2` to `7` words, no colon) and put the explanation in `description:`. (Exception: genuine comparison docs like `"OSPF vs EIGRP"` without a colon pitch.)
- **No stat-stack or clickbait headlines:** Never cram 2 to 3 metrics or counts into a YouTube/Medium headline (`"19 Days, 10 Hours a Day, and 300+ Labs"`, `"12 Times Across 6 Frameworks"`). Leave the numbers inside the prose.
- **No SEO superlatives or packaging words:** Ban `"Ultimate"`, `"Complete"`, `"Comprehensive"`, `"Definitive"`, `"Quick-Revision"`, `"Deep Dive"`, `"Journey"`, `"Mastering"`, `"Everything You Need to Know"`, `"Explore"`, `"Experience"`, `"Discover"`, `"Unlock"`, `"Premium"`, and `"Expert"`.
- **No Substack/Medium mini-thesis `H2`s:** Short posts and personal stories under ~300 words need **zero `##` headings**. When a 300+ word piece genuinely needs jump points, use plain `2` to `5` word literal noun or task labels in sentence case (`Hardware`, `What went wrong`, `Two remotes`, `Run the script`). Never write full-sentence emotional or argument headings (`"Prying open my first customer laptop was terrifying"`, `"Why This Saves You Time"`, `"CDP is Cisco-only by habit, not by design"`).
- **No gerund-led headings:** Cut `"Understanding X"`, `"Exploring Y"`, `"Navigating Z"`. Say the thing directly.
- **Plain casing:** Use sentence case for blog titles and `H2`/`H3` headings (capitalizing only the first word and real proper nouns/acronyms like `CCNA`, `Proxmox`, `Kathmandu`).
- **Vary heading shapes:** Avoid perfectly parallel `H2` grammar, and do not stuff the primary keyword into multiple headings.

## 6. Structural uniformity tells

- Uniform section length: let sections be as long as the content needs. Some can be one paragraph, others five.
- Uniform paragraph shape: break the topic-sentence-plus-two-supporting-sentences pattern. One-sentence paragraphs are allowed.
- Uniform sentence rhythm: mix short punchy sentences with longer ones.
- Uniform bullets: real lists are uneven; some items need a phrase, others need two sentences.
- Recap conclusions: ban "In conclusion", "In summary", "Overall", "Ultimately", and closing paragraphs that restate the intro. End with a concrete final point or natural CTA.
- Parroted FAQ answers: vary answer openings instead of repeating every question verbatim.

## 7. Endings

- No manufactured engagement bait ("Thoughts?", "Agree?", "Curious what others think", "What's worked for you?"). End on the actual final point unless the source or user genuinely asked for a specific question.
- No generic upbeat closers ("The future looks bright", "Exciting times ahead", "A step in the right direction").
- When an article ends with a CTA, write it naturally in first person.

## 8. Formatting tells

- No boldface spam: cut reflexive mid-sentence bolding and lists where every item starts with a `**Bolded Label:**` followed by a colon. In casual writing, cut bold entirely. In articles, bold only when it genuinely aids scanning.
- No decorative symbols: no arrows, stars, or emoji-as-bullets unless brand voice docs or the user explicitly ask for them.
- No ASCII diagrams: never put box-drawing, dashed underlines, or arrow flowcharts inside `text` code blocks. Use a `mermaid` diagram, a light/dark SVG, or a real figure component.
- Straight quotes only (see Section 1).

## 9. The other half: voice

Clean vocabulary alone still reads like AI if the prose is soulless (uniform sentences, no opinions, no uncertainty, Wikipedia tone).
- Casual/social (personal): have opinions, vary rhythm, use "I", acknowledge mixed feelings, be specific about reactions, let a little mess in.
- Casual/social (brand): keep point of view and rhythm, drop confessional vulnerability, use "we" naturally.
- Articles/pages: voice lives around the facts, not instead of them. Keep load-bearing factual sentences clean and quotable; let personality show in framing, transitions, and word choice. Plain beats clever.
- Transcript-derived content: match the speaker's formality, distinctive words, opinions, and natural imprecision.

## 10. Final QC procedure

Run this pass on every deliverable before handoff:

1. Hard-rule scan: search for em dashes (`—`), double hyphens (`--`), curly quotes (`“”‘’`), chatbot artifacts, and backstage/process chatter (sanitizing, redacting, noindex/robots.txt, deduplicating, or explaining agent cleanup steps to visitors). Find and fix all of them.
2. Frequency check: if any single watchlist word appears twice, or three different watchlist words appear in one section, rewrite that section.
3. Structure scan: remove contrastive reframing, negative parallelism, rhetorical-question transitions, and rule-of-three padding.
4. Title & heading scan: check frontmatter `title:` AND every `H2`/`H3` against Section 5 — zero `X: Y` colon-subtitles, zero stat-stack clickbait, zero SEO superlatives (`"Ultimate"`, `"Journey"`), zero full-sentence mini-thesis `H2`s (cut `H2`s completely on short posts; keep needed jump points to `2`–`5` literal words in sentence case). Eyeball section and paragraph lengths so they are not uniform.
5. Endings check: read the last sentence of every section and post on its own. Cut engagement bait or recap conclusions.
6. Source check: verify every stat, anecdote, and specific claim traces to real data, notes, or user input. Nothing invented.
7. Read-aloud test: read it in your head as if out loud. If it sounds like a press release or a bot, fix the voice per Section 9.
