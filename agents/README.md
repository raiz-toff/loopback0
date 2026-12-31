# Agent guides

Task rules for any agent that works on this site: Claude, Gemini, Codex or another tool. This folder belongs to no single tool.

`AGENTS.md` holds the rules that apply to every task. This folder holds the rules for one kind of task each. Read the guide for your task before you write. If your task has no guide, follow `AGENTS.md`.

## How an agent gets here

Each tool reads its own entry file. Every entry file leads to `AGENTS.md`, and `AGENTS.md` points here.

```text
CLAUDE.md   ─┐
GEMINI.md   ─┼─>  AGENTS.md  ─>  agents/README.md  ─>  the guide for the task
(other tool) ┘
```

To add a tool, create its entry file with one line that imports or points to `AGENTS.md`. Do not copy rules into it.

## The tree

```text
AGENTS.md                          rules for every task
CLAUDE.md, GEMINI.md               entry files; each one only loads AGENTS.md
agents/
├── README.md                      this index
├── design-system.md               radii, hairlines, tokens, and UI rules matching the main page
├── visual-assets.md               architectural drafting ruleset & 1-gate SOP for SVGs, diagrams, posters, and LLM images
├── blog-writing.md                owner-authored blog rules: 1-2 line micro-posts allowed, zero thesis inflation
├── human-writing.md               mandatory 10-part human writing ruleset and Final QC pass for all prose
├── writing-guide.md               reusable MDX components (MarkerText, HandNote, etc.) for blogs and notes
├── lab-guides.md                  how to write and edit a lab guide
├── privacy-guard.md               pre-commit & CI guard blocking private SSIDs, homelab IPs, PII, and secrets
├── handwritten-notes.md           how S Pen notes get from the tablet onto the site
├── gallery-drive.md               how /gallery loads photos & EXIF from Google Drive without rebuilds
├── roadmap-gist.md                how to edit the roadmap.json GitHub Gist without breaking /roadmap
└── skill-inbox.md                 shared dump log for future notes, references, and skill candidates
.claude/                           files in Claude's own format
├── brand/
│   └── landing-page-decisions.md  landing page visuals and blog list layout
└── skills/
    ├── blog-cover/SKILL.md        cover images for posts and projects
    └── net-figure/SKILL.md        animated network figures
```

The files under `.claude/` are plain Markdown. Any agent can read them.

## Which file to read

| Task | Read |
| --- | --- |
| Start, edit, or review a blog post under `content/blog/` (including 1–2 line notes) | [blog-writing.md](blog-writing.md) and [human-writing.md](human-writing.md) |
| Write or edit any story, README, project copy, or prose | [human-writing.md](human-writing.md) |
| Build or style UI components, pages, or `/demo-lab` views | [design-system.md](design-system.md) |
| Create or edit any vector SVG, technical diagram, poster, social card, cover, or LLM-generated image | [visual-assets.md](visual-assets.md) and [../.agents/skills/visual-assets/SKILL.md](../.agents/skills/visual-assets/SKILL.md) |
| Write a blog post or note using custom MDX components (`MarkerText`, `HandNote`, etc.) | [writing-guide.md](writing-guide.md) |
| Write or edit a lab guide under `content/docs/labs/` or `content/docs/ccna-labs/` | [lab-guides.md](lab-guides.md) and [privacy-guard.md](privacy-guard.md) |
| Add private SSIDs, IPs, or PII to the leak blocker, or store raw unredacted Obsidian drafts | [privacy-guard.md](privacy-guard.md) |
| Add a handwritten note to a page, or change a note page template, `scripts/notes/` or `<HandNote>` | [handwritten-notes.md](handwritten-notes.md) |
| Change a landing page, a cover or the blog list | [../.claude/brand/landing-page-decisions.md](../.claude/brand/landing-page-decisions.md) |
| Make a cover image | [visual-assets.md](visual-assets.md) and [../.claude/skills/blog-cover/SKILL.md](../.claude/skills/blog-cover/SKILL.md) |
| Make a network figure | [../.claude/skills/net-figure/SKILL.md](../.claude/skills/net-figure/SKILL.md) |
| Dump a note, link, rule, or reference to save for later | [skill-inbox.md](skill-inbox.md) and [../.agents/skills/skill-inbox/SKILL.md](../.agents/skills/skill-inbox/SKILL.md) |
| Edit or sync the `/roadmap` GitHub Gist (`roadmap.json`) | [roadmap-gist.md](roadmap-gist.md) |
| Configure or update the `/gallery` Google Drive folder & EXIF pipeline | [gallery-drive.md](gallery-drive.md) |

## How to add a guide

1. Create one file in this folder for one kind of task.
2. Start the file with the owner's choices, each with its date. Put the rules after them.
3. Add the file to the tree and to the table in this index.
4. Do not copy a guide's rules into `AGENTS.md`. `AGENTS.md` only points here.
5. Do not put a guide in a tool's own folder, such as `.claude/`. Other tools do not look there.
