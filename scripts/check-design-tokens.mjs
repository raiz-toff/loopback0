import fs from "node:fs";
import path from "node:path";

/**
 * Automated Design System Drift Guard (locked 2026-12-30).
 * Scans enforced live UI routes and shared components to block:
 *   1. Off-scale corner radii (`rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-[14px]`, etc.)
 *   2. Chromatic Tailwind UI accents (`emerald-*`, `violet-*`, `amber-*`, `blue-*`, etc.)
 *   3. Retired upstream chrome (`stripe-divider`, `screen-line-top`, `screen-line-bottom`)
 */

const ROOT = process.cwd();

const ENFORCED_TARGETS = [
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/app/not-found.tsx",
  "src/app/about",
  "src/app/contact",
  "src/app/(fuma-home)/blog",
  "src/app/(fuma-home)/gallery",
  "src/app/(fuma-docs)/docs",
  "src/components/ui",
  "src/components/kokonutui",
  "src/components/home",
  "src/components/blog",
  "src/components/gallery",
  "src/components/postcard",
  "src/app/api/postcard",
  "src/components/docs",
  "src/components/ds-navbar.tsx",
  "src/components/related-pages.tsx",
  "src/components/site-footer.tsx",
  "src/components/tooltip.tsx",
  "src/components/scroll-to-top.tsx",
  "src/components/command-menu.tsx",
  "src/components/share-menu.tsx",
  "src/components/pill.tsx",
  "src/lib/site-tabs.tsx",
];

const RULES = [
  {
    name: "Off-scale corner radius (use rounded-lg 7.2px / rounded-md 5.8px / rounded-sm 4.3px)",
    regex: /\brounded-(?:xl|2xl|3xl|4xl|\[(?:1[2-9]|[2-9][0-9])px\])\b/g,
  },
  {
    name: "Chromatic Tailwind UI accent (locked to 100% Pure Neutral oklch(* 0 0))",
    regex:
      /\b(?:(?:bg|text|border|ring|outline|decoration)-(?:emerald|green|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|amber|orange|yellow|lime)-[0-9]{2,3}|(?:bg|text|border|ring)-brand-(?:green|orange|blue|brown))\b/g,
  },
  {
    name: "Retired upstream divider chrome (use SignalRail & SignalDivider instead)",
    regex: /\b(?:stripe-divider|screen-line-top|screen-line-bottom)\b/g,
  },
  {
    name: "Thick colored left-border strip (use uniform 1px --border card + inline icon or status dot)",
    regex: /\bborder-(?:l|s)-\[(?:[3-9]|\d{2,})px\]\b|\bborder-(?:l|s)-[48]\b/g,
  },
];

function collectFiles(targetPath) {
  const abs = path.join(ROOT, targetPath);
  if (!fs.existsSync(abs)) return [];
  const stat = fs.statSync(abs);
  if (stat.isFile()) return [abs];

  const out = [];
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const child = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(child));
    } else if (/\.(?:tsx?|css)$/.test(entry.name)) {
      out.push(path.join(ROOT, child));
    }
  }
  return out;
}

const violations = [];

for (const target of ENFORCED_TARGETS) {
  for (const file of collectFiles(target)) {
    const rel = path.relative(ROOT, file);
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);

    lines.forEach((line, idx) => {
      // Ignore single-line comments explaining what was replaced
      if (/^\s*\/\//.test(line)) return;
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        const match = rule.regex.exec(line);
        if (match) {
          violations.push({
            file: rel,
            line: idx + 1,
            token: match[0],
            rule: rule.name,
          });
        }
      }
    });
  }
}

if (violations.length > 0) {
  console.error("\n✖ Design system drift detected (see agents/design-system.md):\n");
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line} — "${v.token}" → ${v.rule}`);
  }
  console.error(`\nFound ${violations.length} violation(s).\n`);
  process.exit(1);
}

console.log("✓ Design system check passed (0 drift violations)");
