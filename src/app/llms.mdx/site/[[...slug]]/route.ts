import { markdownResponse } from '@/lib/markdown-response';
import {
  buildAboutMarkdown,
  buildBlogIndexMarkdown,
  buildProfileMarkdown,
  getBlogPostMarkdown,
} from '@/lib/overview-markdown';
import { GET as notFoundMarkdown } from '@/app/not-found.md/route';
import { blog } from '@/lib/blog';

export const revalidate = false;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug = [] } = await params;
  const [section, child] = slug;

  if (!section || section === 'home') {
    return markdownResponse(buildProfileMarkdown(), { negotiated: true });
  }

  if (section === 'about' && !child) {
    return markdownResponse(buildAboutMarkdown(), { negotiated: true });
  }

  if (section === 'blog' && !child) {
    return markdownResponse(buildBlogIndexMarkdown(), { negotiated: true });
  }

  if (section === 'blog' && child && slug.length === 2) {
    const postMd = await getBlogPostMarkdown(child);
    if (!postMd) return notFoundMarkdown();
    return markdownResponse(postMd, { negotiated: true });
  }

  return notFoundMarkdown();
}

export function generateStaticParams() {
  return [
    { slug: ['home'] },
    { slug: ['about'] },
    { slug: ['blog'] },
    ...blog.getPages().map((p) => ({ slug: ['blog', p.slugs[0]] })),
  ];
}
