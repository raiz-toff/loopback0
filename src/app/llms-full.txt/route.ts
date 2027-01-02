import { blog } from '@/lib/blog';
import { markdownResponse } from '@/lib/markdown-response';
import { buildAboutMarkdown, buildProfileMarkdown, getBlogPostMarkdown } from '@/lib/overview-markdown';
import { getLLMText, source } from '@/lib/source';

export const revalidate = false;

export async function GET() {
  const [blogSections, docSections] = await Promise.all([
    Promise.all(blog.getPages().map((p) => getBlogPostMarkdown(p.slugs[0]))),
    Promise.all(source.getPages().map(getLLMText)),
  ]);

  const parts = [
    buildProfileMarkdown().trim(),
    buildAboutMarkdown().trim(),
    ...blogSections.filter((s): s is string => Boolean(s)).map((s) => s.trim()),
    ...docSections.map((s) => s.trim()),
  ];

  return markdownResponse(parts.join('\n\n---\n\n') + '\n');
}
