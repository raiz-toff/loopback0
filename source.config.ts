import { defineConfig, defineDocs } from 'fumadocs-mdx/config';
import lastModified from 'fumadocs-mdx/plugins/last-modified';
import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins';
import type { ShikiTransformer } from 'shiki';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';
import {
  cssStringToObject,
  normalizeAttrName,
  rewriteInternalPath,
} from '@/lib/mdx-transforms';

// Minimal structural view of the mdast / mdx-jsx nodes these plugins touch.
type MdxJsxAttribute = {
  type: string;
  name: string;
  value?: unknown;
};

type Node = {
  type?: string;
  lang?: string | null;
  value?: string;
  url?: string;
  name?: string | null;
  attributes?: MdxJsxAttribute[];
  children?: Node[];
};

type EstreeProgram = {
  type: 'Program';
  sourceType: 'module';
  body: unknown[];
};

function objectToEstree(obj: Record<string, string>): EstreeProgram {
  return {
    type: 'Program',
    sourceType: 'module',
    body: [
      {
        type: 'ExpressionStatement',
        expression: {
          type: 'ObjectExpression',
          properties: Object.entries(obj).map(([key, value]) => ({
            type: 'Property',
            method: false,
            shorthand: false,
            computed: false,
            kind: 'init',
            key: /^[A-Za-z_$][\w$]*$/.test(key)
              ? { type: 'Identifier', name: key }
              : { type: 'Literal', value: key },
            value: { type: 'Literal', value: String(value) },
          })),
        },
      },
    ],
  };
}

// Convert fenced ```mermaid code blocks into <Mermaid chart="..." /> so the
// diagrams render via the client component instead of showing as raw code.
function remarkMermaid() {
  const visit = (node: Node | null, parent: Node | null, index: number | null) => {
    if (node?.type === 'code' && node.lang === 'mermaid' && parent?.children && index !== null) {
      parent.children[index] = {
        type: 'mdxJsxFlowElement',
        name: 'Mermaid',
        attributes: [
          { type: 'mdxJsxAttribute', name: 'chart', value: node.value },
        ],
        children: [],
      };
      return;
    }
    if (Array.isArray(node?.children)) {
      node.children.forEach((child, i) => visit(child, node, i));
    }
  };
  return (tree: Node) => visit(tree, null, null);
}

// Fix raw HTML authored for Starlight so it is valid React/JSX:
//  - raw <p> -> <div> so markdown paragraphs inside don't nest <p> in <p>
//  - normalize attribute names (class, stroke-width, etc.)
//  - rewrite internal links to the /docs base (raw <a> and markdown links)
function remarkFixJsxHtml() {
  const visit = (node: Node | null) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'link' && typeof node.url === 'string') {
      node.url = rewriteInternalPath(node.url);
    }
    if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
      if (node.name === 'p') node.name = 'div';
      if (Array.isArray(node.attributes)) {
        for (const attr of node.attributes) {
          if (attr.type !== 'mdxJsxAttribute') continue;
          if (attr.name === 'href' && typeof attr.value === 'string') {
            attr.value = rewriteInternalPath(attr.value);
          }
          attr.name = normalizeAttrName(attr.name);
        }
      }
    }
    if (Array.isArray(node.children)) node.children.forEach(visit);
  };
  return (tree: Node) => visit(tree);
}

function remarkStyleStringToObject() {
  const visit = (node: Node | null) => {
    if (!node || typeof node !== 'object') return;
    if (
      (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
      Array.isArray(node.attributes)
    ) {
      for (const attr of node.attributes) {
        if (attr.type === 'mdxJsxAttribute' && attr.name === 'style' && typeof attr.value === 'string') {
          const obj = cssStringToObject(attr.value);
          attr.value = {
            type: 'mdxJsxAttributeValueExpression',
            value: JSON.stringify(obj),
            data: { estree: objectToEstree(obj) },
          };
        }
      }
    }
    if (Array.isArray(node.children)) node.children.forEach(visit);
  };
  return (tree: Node) => visit(tree);
}

// Custom frontmatter fields carried over from the previous Starlight site.
// Kept tolerant on purpose so no existing document fails validation.
// See https://fumadocs.dev/docs/mdx/collections
// `.nullish()` everywhere: empty YAML keys (e.g. `tech_stack:` with no value)
// parse to null, and many documents carry blank fields.
// Obsidian empty list items (`- `) parse as `null` inside arrays, so filter them out.
const stringArrayNullish = z
  .array(z.string().nullable())
  .transform((arr) => arr.filter((v): v is string => typeof v === 'string' && v.length > 0))
  .nullish();

const customFrontmatter = pageSchema.extend({
  // media
  image: z.string().nullish(),
  cover: z.string().nullish(),
  coverDark: z.string().nullish(),
  sticker: z.string().nullish(),
  // taxonomy
  tags: stringArrayNullish,
  categories: stringArrayNullish,
  featured: z.boolean().nullish(),
  draft: z.boolean().nullish(),
  pagefind: z.boolean().nullish(),
  // ordering / routing carried from Starlight (translated to meta.json where needed)
  weight: z.number().nullish(),
  slug: z.string().nullish(),
  sidebar: z.any().nullish(),
  // project metadata
  status: z.string().nullish(),
  summary: z.string().nullish(),
  website: z.string().nullish(),
  demo: z.string().nullish(),
  github: z.string().nullish(),
  tech_stack: z.union([z.array(z.string()), z.string()]).nullish(),
  links: z.any().nullish(),
  // dates: YAML may parse these as Date or leave as string
  date: z.union([z.string(), z.date()]).nullish(),
  // diagrams / misc
  topology: z.string().nullish(),
  // Show the "Curious how this diagram was made?" Marrow note under the topology.
  marrowNote: z.boolean().nullish(),
  // Unfinished page: a hazard-framed notice at the top. `true` uses the default
  // message; a string replaces it.
  construction: z.union([z.boolean(), z.string()]).nullish(),
  // Lab pages: what the lab covers, shown as a checklist above the topology.
  covers: z.array(z.string()).nullish(),
  // How-to posts: what the reader ends with, and what they need before step one.
  outcome: z.string().nullish(),
  needs: z.string().nullish(),
  timeline: z
    .array(
      z.object({
        date: z.string(),
        title: z.string(),
        summary: z.string(),
        steps: z.array(z.string()),
        tags: z.array(z.string()),
      }),
    )
    .nullish(),
});

export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    files: ['**/*.{md,mdx}', '!**/.obsidian/**'],
    schema: customFrontmatter,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    files: ['**/*.{json,yaml}', '!**/.obsidian/**'],
    schema: metaSchema,
  },
});

// Blog lives outside the docs tree (standalone /blog routes, no sidebar) —
// same tolerant frontmatter, same MDX pipeline.
export const blogPosts = defineDocs({
  dir: 'content/blog',
  docs: {
    files: ['**/*.{md,mdx}', '!**/.obsidian/**'],
    schema: customFrontmatter,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    files: ['**/*.{json,yaml}', '!**/.obsidian/**'],
    schema: metaSchema,
  },
});

// Exposes the fence language on <pre data-lang>, so the code block header can
// label untitled blocks ("bash", "cisco") instead of a generic "Code".
const transformerLang: ShikiTransformer = {
  name: 'portfolio:lang',
  pre(node) {
    if (this.options.lang) node.properties['data-lang'] = this.options.lang;
    return node;
  },
};

export default defineConfig({
  // page.data.lastModified from git (sitemap lastmod, dateModified in JSON-LD).
  // Vercel needs VERCEL_DEEP_CLONE=true, or a shallow clone dates every file wrong.
  plugins: [lastModified()],
  mdxOptions: {
    remarkPlugins: [remarkMermaid, remarkFixJsxHtml, remarkStyleStringToObject],
    rehypeCodeOptions: {
      ...rehypeCodeDefaultOptions,
      transformers: [...(rehypeCodeDefaultOptions.transformers ?? []), transformerLang],
    },
  },
});
