import { source } from '@/lib/source';
import { llms } from 'fumadocs-core/source';
import { markdownResponse } from '@/lib/markdown-response';
import { getPosts } from '@/lib/blog-posts';
import { certInterfaces, identity, links, projects } from '@/data/profile';
import { author, githubRepoUrl, siteDescription, siteUrl } from '@/lib/shared';

export const revalidate = false;

const abs = (path: string) => (path.startsWith('http') ? path : new URL(path, siteUrl).toString());

/**
 * `/llms.txt` (llmstxt.org format): who the site belongs to, verified credentials,
 * open-source projects, blog posts, and the full docs/labs index.
 */
export function GET() {
  const posts = getPosts()
    .map((post) => `- [${post.title}](${abs(post.url)})${post.description ? `: ${post.description}` : ''}`)
    .join('\n');

  const projectLines = projects
    .map(
      (p) =>
        `- [${p.name}](${abs(p.page ?? p.docs ?? p.source ?? '/docs/projects')}) (${p.stack}): ${p.description}`,
    )
    .join('\n');

  const certLines = certInterfaces
    .slice(0, 3)
    .map((c) => `- ${c.desc}${c.date ? ` (${c.date})` : ''}${c.href ? ` · [Verify](${c.href})` : ''}`)
    .join('\n');

  const docsIndex = llms(source)
    .index()
    .replace(/^# Docs\s*/, '')
    .replace(/\]\((\/[^)]*)\)/g, (_, path: string) => `](${abs(path)})`);

  const body = [
    `# ${identity.name}`,
    '',
    `> ${siteDescription}`,
    '',
    `${identity.name} is a CCNA and CCST certified networking graduate (Canadore College, Toronto, Ontario, Canada) with a background in chip-level motherboard repair and hardware QC diagnostics at Geek Squad City. He builds open-source networking and self-hosted tools (Marrow, MileWage, tunit, GiveItAccess) and documents Cisco, MikroTik, Proxmox, EVE-NG, Cisco CML, and Windows Server labs.`,
    '',
    `Every page supports \`Accept: text/markdown\` or a \`.md\` suffix (for example ${abs('/about.md')}, ${abs('/blog.md')}, ${abs('/docs/labs.md')}), and the complete corpus is at [llms-full.txt](${abs('/llms-full.txt')}).`,
    '',
    '## Profiles & Feeds',
    '',
    `- [Website](${abs('/')})`,
    `- [About & Career Story](${abs('/about')})`,
    `- [Learning Roadmap](${abs('/roadmap')})`,
    `- [Photography Gallery](${abs('/gallery')})`,
    `- [Contact](${abs('/contact')})`,
    `- [GitHub (@raiz-toff)](${links.github})`,
    `- [LinkedIn (rjneupane)](${author.linkedin})`,
    `- [Credly Certifications](${links.credly})`,
    `- [X / Twitter (@Raiztoff)](${links.x})`,
    `- [Site Source Repository (${githubRepoUrl.replace('https://github.com/', '')})](${githubRepoUrl})`,
    `- [Full Markdown Corpus (llms-full.txt)](${abs('/llms-full.txt')})`,
    `- [RSS Feed](${abs('/rss.xml')})`,
    '',
    '## Certifications',
    '',
    certLines,
    '',
    '## Open-Source Projects',
    '',
    projectLines,
    `- [GiveItAccess](${abs('/blog/giveitaccess')}) (python · linux · windows): Capability secret broker isolating SSH keys and API tokens from AI coding agents.`,
    '',
    '## Blog',
    '',
    posts,
    '',
    '## Docs & Labs',
    '',
    docsIndex.trim(),
    '',
  ].join('\n');

  return markdownResponse(body);
}
