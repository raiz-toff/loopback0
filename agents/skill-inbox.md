# Skill inbox

Central dump log for links, notes, preferences, rules, tools, and corrections the owner drops during work. Any agent working in this repo reads this file and `.agents/skills/skill-inbox/SKILL.md`.

## The owner's choices

| Date | Choice |
| --- | --- |
| 2026-12-15 | Save dumped notes, references, and rules here so future agents can find and follow them. |
| 2026-12-15 | If a dumped item warrants a new dedicated skill in `.agents/skills/` (and `agents/`), ask the owner before creating it. |
| 2026-12-15 | Before starting any task, check whether an existing skill or guide in `agents/README.md` or `.agents/skills/` covers it, and follow it. |
| 2026-12-15 | Never store sensitive information in any skill or guide (this repo is public). |

## Privacy rule

This file and every skill under `.agents/skills/` and `agents/` may be pushed to GitHub. Never save:

- Personal emails, phone numbers, or home addresses
- API keys, tokens, passwords, cookies, or `.env` values
- Local LAN IPs or private hostnames
- Resume files or private links/credentials

If a dump contains any of those, strip the value before saving and let the owner know in chat.

## How to handle a new dump

1. Add one entry under `## Log` with today's date, a short topic label, and the core note or link.
2. Check if the item duplicates an existing rule in `agents/` or `.agents/skills/`. If it updates an existing skill, point that out.
3. If the item is big enough or repeatable enough to deserve its own skill, ask the owner: "Want me to turn this into its own skill under `.agents/skills/<name>/` and `agents/<name>.md`?"
4. Do not create a new skill without asking first.

## Log

| Date | Topic | Note / Reference | Status |
| --- | --- | --- | --- |
| 2026-12-15 | Setup | Created `skill-inbox` to capture future dumps and route them to skills with owner approval. | active |
| 2026-12-30 | Globe UI | Prefer clean vector orthographic globes (`d3-geo` + `world-atlas/land-110m.json` with continent outline strokes or flat solid land) over glowing dot-matrix (`cobe`) shaders. | active |
| 2026-12-30 | Progressive disclosure | Use parenthetical, layered progressive disclosure on editorial/main pages: 1–2 interactive triggers/disclosures per paragraph keeps prose calm, whereas packing 4–5 triggers into one sentence/line reads as visual bloat. | active |
| 2026-12-30 | Voice & parentheticals | Understatement over hype: honest beginner/annoyance framing builds trust (over-polished self-importance triggers suspicion); use parentheticals `( ... )` like lowering your voice to slip personality/honest detail into a modest main sentence. | active |
| 2026-12-30 | Bio / About voice rules | Present-first, flat-affect paratactic inventory (field-note voice, no redemption arc): (1) drop causal bridges ("which led me to", "before I ever"); (2) keep work, school, labs, and tools parallel; (3) parentheticals `( )` must stay grammatically removable; (4) no KPI/quota padding (keep numbers only for physical constraints); (5) flat close on what you're looking for (no punchline/thesis). | active |
| 2026-12-31 | Blog length & anti-thesis | Promoted to `agents/blog-writing.md` and `.agents/skills/blog-writing/SKILL.md`: owner writes blog posts himself; even 1–2 lines is a valid complete post (zero `H2` headings, zero padding, zero thesis inflation). | promoted |

## 2026-12-31 — Visual Assets SOP simplified to 1-Gate Direct Apply
- **Rule:** Keep **Gate 1** (render 3 distinct visual concepts as actual viewable images so Rajkumar picks visually). Remove **Gate 2**'s extra approval pause: once Rajkumar picks a concept, immediately render paired `-light` (`#FFFFFF`) and `-dark` (`#09090B`) files, run the 8-point QC audit yourself, wire them directly into live pages, and show the rendered dark mode visuals in your reply.
- **Updated in:** `agents/visual-assets.md`, `.agents/skills/visual-assets/SKILL.md`, `.claude/skills/blog-cover/SKILL.md`, and `agents/README.md`.

## 2026-12-31 — Anti-AI Title & Heading Choosing SOP
- **Rule:** Post `title:` frontmatter and any `##`/`###` headings must sound like a human naming a note in Obsidian, never an AI copywriter:
  1. Ban `X: Y` colon-subtitles (`[Tool]: [Pitch]`, `[Gerund]: [Subtitle]`, `[Hook]: [What Happened]`) — keep `title:` to one plain `2`–`7` word phrase and put context in `description:`.
  2. Ban YouTube/Medium stat-stack brags (`"19 Days, 10 Hours a Day, and 300+ Labs"`, `"12 Times Across 6 Frameworks"`).
  3. Ban SEO superlatives (`"Ultimate"`, `"Complete"`, `"Quick-Revision"`, `"Journey"`, `"Deep Dive"`).
  4. Zero `##` headings on short posts (<300 words); on 300+ word multi-part guides, use plain `2`–`5` word literal labels in sentence case (`Hardware`, `What went wrong`), never full-sentence Substack mini-thesis headings or `"X, not Y"` contrasts. Also removed the conflicting `"Elevator Test"` / `"Why This Saves You Time"` rule from `AGENTS.md`.
- **Updated in:** `agents/blog-writing.md`, `agents/human-writing.md`, `.agents/skills/blog-writing/SKILL.md`, `.agents/skills/human-writing/SKILL.md`, and `AGENTS.md`.

## 2026-12-31 — Automated Privacy & Homelab Leak Guard
- **Rule:** Prevent `draft: true` Obsidian notes or agent edits from ever committing real Wi-Fi SSIDs, upstream ISP identifiers, homelab VLAN 30 / Proxmox management IPs, Tailscale addresses, resumes, or secrets:
  1. Added `scripts/check-privacy.mjs` (`npm run privacy:check`, wired into `npm run lint` and `.githooks/pre-commit`) using generic regex rules + salted SHA-256 token hashes + gitignored `private/privacy-blocklist.json` (so private strings are never written in tracked scanner files).
  2. Added `/content/private/` and `content/**/private-*` to `.gitignore` so unredacted Obsidian scratch notes stay out of git automatically.
- **Documented in:** `agents/privacy-guard.md` and `agents/README.md`.
