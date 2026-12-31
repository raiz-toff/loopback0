import type { Metadata } from 'next';
import { getPosts, getTags } from '@/lib/blog-posts';
import { BlogBackLink, BlogDescription, BlogHeader, BlogTagCards, BlogTitle } from '@/components/blog';
import SiteFooter from '@/components/site-footer';
import { SignalDivider, SignalRail } from '@/components/ui/signal-rail';

export const metadata: Metadata = {
  title: 'Blog tags',
  description: 'Every tag used across the blog.',
};

export default function TagsPage() {
  const tags = getTags(getPosts());

  return (
    <div className="flex flex-1 flex-col">
      <SignalRail>
        <main className="flex w-full flex-1 flex-col gap-5 px-4 pt-8 pb-12 sm:px-7 sm:pt-11">
          <BlogHeader>
            <BlogBackLink href="/blog" />
            <BlogTitle>All tags</BlogTitle>
            <BlogDescription>{tags.length} tags in total.</BlogDescription>
          </BlogHeader>
          <SignalDivider className="mb-0" />
          <BlogTagCards tags={tags} />
        </main>
        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}
