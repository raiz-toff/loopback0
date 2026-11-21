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
└── lab-guides.md                  how to write and edit a lab guide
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
| Write or edit a lab guide under `content/docs/labs/` or `content/docs/ccna-labs/` | [lab-guides.md](lab-guides.md) |
| Change a landing page, a cover or the blog list | [../.claude/brand/landing-page-decisions.md](../.claude/brand/landing-page-decisions.md) |
| Make a cover image | [../.claude/skills/blog-cover/SKILL.md](../.claude/skills/blog-cover/SKILL.md) |
| Make a network figure | [../.claude/skills/net-figure/SKILL.md](../.claude/skills/net-figure/SKILL.md) |

## How to add a guide

1. Create one file in this folder for one kind of task.
2. Start the file with the owner's choices, each with its date. Put the rules after them.
3. Add the file to the tree and to the table in this index.
4. Do not copy a guide's rules into `AGENTS.md`. `AGENTS.md` only points here.
5. Do not put a guide in a tool's own folder, such as `.claude/`. Other tools do not look there.
