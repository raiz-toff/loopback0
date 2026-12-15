# Editing the roadmap Gist

How to edit the `roadmap.json` GitHub Gist so `/roadmap` stays aligned with the site and never falls back to stale data or fails validation.

## How loading works

The loader in `src/lib/roadmap/github.ts` reads the roadmap in this order:

1. If `ROADMAP_USE_LOCAL=true`, it reads `src/lib/roadmap/roadmap.json` from the repo.
2. Otherwise, if `ROADMAP_GIST_ID` is set, it fetches `https://api.github.com/gists/<id>` and reads the file named **`roadmap.json`**.
3. If `ROADMAP_GIST_ID` is empty and `ROADMAP_GITHUB_URL` is set, it fetches that raw JSON URL.
4. If the fetch fails, the file is missing, JSON is invalid, or Zod schema validation fails, the site silently falls back to the local seed (`src/lib/roadmap/roadmap.json`).

Results are cached for **60 seconds** (`revalidate: 60`).

## Rules so nothing breaks

1. Keep the Gist filename exact: **`roadmap.json`**.
2. Keep the file valid JSON: double quotes only, no trailing commas, no comments.
3. Keep the top-level envelope exact:

```json
{
  "updatedAt": "2026-12-15T08:02:00Z",
  "roadmaps": [
    {
      "id": "network-engineer",
      "title": "This Is How It's Going",
      "description": "I will become a network engineer, keeping track of it here.",
      "layout": "vertical",
      "updatedAt": "2026-12-15T08:02:00Z",
      "items": []
    }
  ]
}
```

4. Keep every `id` non-empty and unique within its list. Avoid renaming existing IDs because links and phase lookups depend on them.
5. Use only allowed enum values from `src/lib/roadmap/schema.ts`:
   - `status`: `"queued"`, `"in-progress"`, or `"completed"` (defaults to `"queued"`).
   - `layout`: `"horizontal"`, `"vertical"`, `"fishbone"`, or `"winding"` (keep `"vertical"` for the live site).
   - `kind`: `"card"`, `"group"`, or `"stack"`.
   - `side`: `"left"` or `"right"`.
   - `column`: `1` or `2`.
   - `columns`: `1`, `2`, or `3`.
   - `direction`: `"x"` or `"y"`.
   - `resources[].type`: `"lab"`, `"blog"`, `"badge"`, `"doc"`, or `"video"`.
6. Update `updatedAt` (ISO-8601 UTC string) at both the root level and inside `roadmaps[0]` when you make edits.
7. For `markdown` notes inside a node, supported inline markers are `{{highlight:text}}`, `{{circle:text}}`, `{{underline:text}}`, `{{box:text}}`, and `{{strike:text}}`.
8. Keep `href` and `image` paths valid: site-relative paths must start with `/` (like `/docs/labs/vlan-labs/access-vlan` or `/img/...`), and external links must include `https://`.

## Phase and counting rules

- Top-level items inherit `phase` from the item above them. Set `"phase": "Your Phase Name"` on the **first** item of each new phase (for example, `"Certifications"`, `"Core Networking & Labs"`, `"Homelab & Infrastructure"`, `"Automation & Tooling"`, `"Web & Design"`).
- Nodes with `kind: "group"` or `kind: "stack"` that have `children` are treated as containers and are not double-counted in the progress bar.
- A parent's displayed status is derived from its children automatically: all done = `completed`, any done or in-progress = `in-progress`, none started = `queued`.

## Minimal node example

```json
{
  "id": "web-design",
  "phase": "Web & Design",
  "title": "Web Design & Frontend",
  "status": "in-progress",
  "href": "/blog/portfoolio",
  "children": [
    {
      "id": "design-foundations",
      "title": "Design & Graphics",
      "kind": "stack",
      "side": "left",
      "status": "completed",
      "children": [
        {
          "id": "svg-diagrams",
          "title": "SVG & Brand Marks",
          "status": "completed",
          "markdown": "Custom marks, adaptive light/dark diagrams, and the curved ArcPicker dial."
        }
      ]
    }
  ]
}
```

## Validate before pasting into the Gist

If you edit `src/lib/roadmap/roadmap.json` locally first, validate it against the real schema before pasting into GitHub Gist:

```bash
npx vitest run src/lib/roadmap/schema.test.ts src/lib/roadmap/tree.test.ts
```

Or validate the raw JSON syntax alone:

```bash
node -e 'JSON.parse(require("fs").readFileSync("src/lib/roadmap/roadmap.json", "utf8")); console.log("Valid JSON")'
```

## Keep the repo and Gist in sync

When you update `src/lib/roadmap/roadmap.json` in the repo (or paste changes into the Gist), copy the exact same JSON to the other place so the fallback seed always matches what is live on the Gist. Wait about 60 seconds after saving the Gist, then refresh `/roadmap`.
