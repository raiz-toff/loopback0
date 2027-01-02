import Link from 'next/link';
import type { Metadata } from 'next';
import { Rss, TagIcon } from 'lucide-react';
import Image from 'next/image';
import { getPostsWithMinutes, getTags, type BlogPost } from '@/lib/blog-posts';
import { BlogFeaturedCard } from '@/components/blog';
import RNMark from '@/components/rn-mark';
import SiteFooter from '@/components/site-footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SignalDivider, SignalRail } from '@/components/ui/signal-rail';
import { siteOpenGraph, siteTwitter } from '@/lib/site-metadata';

const subtitle = 'Stories, field notes, and the occasional detour.';
const seoDescription =
  'Networking, homelab, and hardware field notes by Rajkumar Neupane: Cisco CCNA, Proxmox, Linux security, and open-source tools.';

export const metadata: Metadata = {
  title: 'Networking & Homelab Blog',
  description: seoDescription,
  alternates: { canonical: '/blog' },
  openGraph: {
    ...siteOpenGraph,
    title: 'Networking & Homelab Blog · Rajkumar Neupane',
    description: seoDescription,
    url: '/blog',
    images: [{ url: '/og/blog/index', width: 1200, height: 630, alt: 'Blog - Rajkumar Neupane' }],
  },
  twitter: {
    ...siteTwitter,
    title: 'Networking & Homelab Blog · Rajkumar Neupane',
    description: seoDescription,
    images: ['/og/blog/index'],
  },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const rowDate = (d?: Date) => (d ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : '');

function PostRow({ post }: { post: BlogPost }) {
  return (
    <li>
      <Link
        href={post.url}
        className="group grid grid-cols-[96px_1fr] items-center gap-4 rounded-md px-2 py-2.5 transition-colors hover:bg-muted sm:grid-cols-[132px_1fr_auto]"
      >
        <div className="relative aspect-video overflow-hidden rounded-sm bg-muted outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
          {post.image ? (
            <>
              <Image
                src={post.image}
                alt=""
                fill
                sizes="132px"
                unoptimized={post.image.startsWith('http')}
                className={post.imageDark ? 'object-cover dark:hidden' : 'object-cover'}
              />
              {post.imageDark ? (
                <Image
                  src={post.imageDark}
                  alt=""
                  fill
                  sizes="132px"
                  unoptimized={post.imageDark.startsWith('http')}
                  className="hidden object-cover dark:block"
                />
              ) : null}
            </>
          ) : (
            <span className="absolute inset-0 flex items-center justify-center">
              <RNMark className="h-auto w-[36%]" />
            </span>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm leading-snug font-medium tracking-tight text-balance text-foreground group-hover:underline group-hover:underline-offset-4 sm:text-[15px]">
            {post.title}
          </h3>
          {post.description ? (
            <p className="mt-0.5 hidden truncate text-xs/relaxed text-muted-foreground sm:block">
              {post.description}
            </p>
          ) : null}
          <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums sm:hidden">
            {rowDate(post.date)}
            {post.minutes ? ` · ${post.minutes}m` : ''}
          </p>
        </div>

        <div className="hidden text-right font-mono text-[11px] text-muted-foreground tabular-nums sm:block">
          <div>{rowDate(post.date)}</div>
          {post.minutes ? <div className="opacity-70">{post.minutes}m</div> : null}
        </div>
      </Link>
    </li>
  );
}

const TAG_STRIP = 8;

export default async function BlogIndexPage() {
  const posts = await getPostsWithMinutes();
  const [latest, ...rest] = posts;
  const tags = getTags(posts);

  return (
    <div className="flex flex-1 flex-col">
      <SignalRail>
        <main className="w-full flex-1 px-4 pt-8 pb-12 sm:px-7 sm:pt-11">
          <header className="flex flex-col gap-4 pb-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="heading-serif text-3xl text-foreground">Blog</h1>
                <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/blog/tags" />}
                >
                  <TagIcon />
                  <span>All tags ({tags.length})</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="RSS feed"
                  nativeButton={false}
                  render={<Link href="/rss.xml" />}
                >
                  <Rss />
                </Button>
              </div>
            </div>

            {tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.slice(0, TAG_STRIP).map((tag) => (
                  <Link key={tag.slug} href={tag.url}>
                    <Badge variant="secondary" className="font-mono hover:bg-muted">
                      {tag.name}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : null}
          </header>

          {latest ? (
            <>
              <SignalDivider />
              <section aria-label="Latest post" className="pb-6">
                <BlogFeaturedCard post={latest} />
              </section>
            </>
          ) : null}

          {rest.length > 0 ? (
            <section aria-labelledby="earlier-posts" className="pt-2">
              <SignalDivider />
              <div className="mb-2.5 flex items-baseline justify-between">
                <h2 id="earlier-posts" className="heading-serif text-xl text-foreground">
                  Earlier posts
                </h2>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {rest.length} posts
                </span>
              </div>
              <ul className="-mx-2 divide-y divide-border/65">
                {rest.map((post) => (
                  <PostRow key={post.url} post={post} />
                ))}
              </ul>
            </section>
          ) : null}
        </main>

        <SiteFooter embedded />
      </SignalRail>
    </div>
  );
}
