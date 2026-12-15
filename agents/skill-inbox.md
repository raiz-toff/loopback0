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
