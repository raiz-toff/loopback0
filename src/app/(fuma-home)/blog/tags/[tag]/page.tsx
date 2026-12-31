import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPosts, getTagPosts, getTags } from '@/lib/blog-posts';
import { BlogBackLink, BlogCards, BlogDescription, BlogHeader, BlogTitle } from '@/components/blog';
import SiteFooter from '@/components/site-footer';
import { SignalDivider, SignalRail } from '@/components/ui/signal-rail';

export default async function TagPage(props: { params: Promise<{ tag: string }> }) {
  const { tag } = await props.params;
  const result = getTagPosts(getPosts(), tag);
  if (!result) notFound();

  return (
    <div className="flex flex-1 flex-col">
      <SignalRail>
        <main className="flex w-full flex-1 flex-col gap-5 px-4 pt-8 pb-12 sm:px-7 sm:pt-11">
          <BlogHeader>
            <BlogBackLink href="/blog/tags">All tags</BlogBackLink>
            <BlogTitle>{result.tag.name}</BlogTitle>
            <BlogDescription>{result.posts.length} matching posts.</BlogDescription>
          </BlogHeader>
          <SignalDivider className="mb-0" />
          <BlogCards posts={result.posts} />
        </main>
        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ tag: string }> }): Promise<Metadata> {
  const { tag } = await props.params;
  const result = getTagPosts(getPosts(), tag);
  if (!result) notFound();
  return {
    title: `${result.tag.name} · Blog`,
    description: `Posts tagged ${result.tag.name}.`,
  };
}

export function generateStaticParams(): { tag: string }[] {
  return getTags(getPosts()).map((tag) => ({ tag: tag.slug }));
}
