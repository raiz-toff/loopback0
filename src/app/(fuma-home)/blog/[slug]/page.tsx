import Image from 'next/image';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { blog, postDate, readingMinutes } from '@/lib/blog';
import { findPost, getPosts } from '@/lib/blog-posts';
import { getMDXComponents } from '@/components/docs/mdx';
import { Lightbox } from '@fumadocs/base-ui/components/image-zoom';
import { author, siteUrl } from '@/lib/shared';
import { resolveOgCover, twitterHandle } from '@/lib/site-metadata';
import { WEBSITE_ID, jsonLd as toJsonLd, personRef } from '@/lib/person-schema';
import SiteFooter from '@/components/site-footer';
import { PageComments } from '@/components/comments/page-comments';
import { Backlinks } from '@/components/backlinks';
import { RelatedPages } from '@/components/related-pages';
import { getBacklinks } from '@/lib/backlinks';
import { isRealUpdate, relatedPages } from '@/lib/related';
import { HISTORY_START, relatedCandidates } from '@/lib/related-data';
import { ReadingStripe } from '@/components/reading-stripe';
import ShareMenu from '@/components/share-menu';
import { Card, CardContent } from '@/components/ui/card';
import { SignalDivider } from '@/components/ui/signal-rail';
import {
  BlogBackLink,
  BlogBody,
  BlogDate,
  BlogDescription,
  BlogHeader,
  BlogPage,
  BlogPostNav,
  BlogTags,
  BlogTitle,
} from '@/components/blog';

export default async function BlogPostPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const page = blog.getPage([slug]);
  const found = page && findPost(getPosts(), page.url);
  if (!page || !found) notFound();

  const { post, newer, older } = found;
  const MDX = page.data.body;
  const text = await page.data.getText('processed');
  const date = postDate(page.data.date);
  const showUpdated = isRealUpdate(date ?? undefined, page.data.lastModified, HISTORY_START);
  const candidates = relatedCandidates();
  const related = relatedPages(candidates.find((c) => c.url === page.url)!, candidates);
  const backlinks = await getBacklinks(page.url);

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const resolvedImage = resolveOgCover(page.data.cover, `/og/blog/${slug}`);
  const abs = (p: string) => new URL(p, siteUrl).toString();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: page.data.title,
        description: page.data.description ?? undefined,
        url: abs(page.url),
        image: abs(resolvedImage),
        inLanguage: 'en-CA',
        wordCount,
        datePublished: date?.toISOString(),
        dateModified: (page.data.lastModified && date && page.data.lastModified > date ? page.data.lastModified : date)?.toISOString(),
        keywords: post.tags.length > 0 ? post.tags.map((t) => t.name).join(', ') : undefined,
        author: personRef,
        publisher: personRef,
        mainEntityOfPage: abs(page.url),
        isPartOf: { '@id': WEBSITE_ID },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: abs('/blog') },
          { '@type': 'ListItem', position: 3, name: page.data.title, item: abs(page.url) },
        ],
      },
    ],
  };

  return (
    <div className="flex flex-1 flex-col">
      <ReadingStripe />
      <BlogPage toc={page.data.toc}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }}
        />

        <BlogHeader>
          <div className="flex w-full flex-wrap items-center justify-between gap-3 font-mono text-xs text-muted-foreground tabular-nums">
            <BlogBackLink href="/blog">blog</BlogBackLink>
            <span className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
              {post.date && <BlogDate date={post.date} />}
              {showUpdated && page.data.lastModified ? (
                <>
                  <span aria-hidden className="text-muted-foreground/40">·</span>
                  <span className="text-foreground">
                    Updated <BlogDate date={page.data.lastModified} />
                  </span>
                </>
              ) : null}
              <span aria-hidden className="text-muted-foreground/40">·</span>
              <span>{readingMinutes(text)} min read</span>
              <span aria-hidden className="text-muted-foreground/40">·</span>
              <ShareMenu
                title={post.title}
                url={page.url}
                showLabel
                triggerClassName="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-3.5"
              />
            </span>
          </div>
          <BlogTitle className="mt-1">{post.title}</BlogTitle>
          <BlogDescription>{post.description}</BlogDescription>
        </BlogHeader>

        <SignalDivider className="mb-0" />

        {post.image ? (
          <div className="relative aspect-[2/1] w-full overflow-hidden rounded-lg outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
            <Image
              src={post.image}
              alt={post.title}
              fill
              sizes="(min-width: 768px) 704px, 90vw"
              preload={!post.image.startsWith('http')}
              loading={post.image.startsWith('http') ? 'eager' : undefined}
              fetchPriority="high"
              unoptimized={post.image.startsWith('http')}
              className={post.imageDark ? 'object-cover dark:hidden' : 'object-cover'}
            />
            {post.imageDark ? (
              <Image
                src={post.imageDark}
                alt={post.title}
                fill
                sizes="(min-width: 768px) 704px, 90vw"
                loading="eager"
                unoptimized={post.imageDark.startsWith('http')}
                className="hidden object-cover dark:block"
              />
            ) : null}
          </div>
        ) : null}

        {page.data.outcome ? (
          <Card size="sm">
            <CardContent>
              <dl className="grid gap-x-6 gap-y-2.5 text-xs/relaxed sm:grid-cols-[auto_1fr]">
                <dt className="font-mono text-muted-foreground">You end with</dt>
                <dd className="text-foreground">{page.data.outcome}</dd>
                {page.data.needs ? (
                  <>
                    <dt className="font-mono text-muted-foreground">You need</dt>
                    <dd className="text-foreground">{page.data.needs}</dd>
                  </>
                ) : null}
              </dl>
            </CardContent>
          </Card>
        ) : null}

        <BlogBody>
          <Lightbox>
            <MDX components={getMDXComponents()} />
          </Lightbox>
        </BlogBody>

        <SignalDivider className="mb-0" />

        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
          {post.authors.map((a) => (
            <a
              key={a.name}
              href={a.url}
              className="inline-flex items-center gap-2 text-xs transition-colors hover:underline"
            >
              {a.image && (
                <Image
                  src={a.image}
                  alt=""
                  width={20}
                  height={20}
                  className="size-5 rounded-sm object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                />
              )}
              <span className="font-medium">{a.name}</span>
            </a>
          ))}
          <div className="ms-auto flex flex-wrap items-center gap-2.5">
            <BlogTags tags={post.tags} />
            <ShareMenu
              title={post.title}
              url={page.url}
              showLabel
              popupSide="top"
              triggerClassName="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-3.5"
            />
          </div>
        </div>

        <aside aria-label="Related posts, navigation, and comments" className="contents">
          <Backlinks items={backlinks} className="w-full" />
          <RelatedPages items={related} className="w-full" />

          <BlogPostNav newer={newer} older={older} />

          <div className="w-full pt-2">
            <SignalDivider />
            <PageComments page={page.url} className="w-full" />
          </div>
        </aside>
      </BlogPage>
      <SiteFooter />
    </div>
  );
}

export function generateStaticParams() {
  return blog.getPages().map((page) => ({ slug: page.slugs[0] }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const page = blog.getPage([slug]);
  if (!page) notFound();

  const date = postDate(page.data.date);
  const modified = page.data.lastModified && date && page.data.lastModified > date ? page.data.lastModified : date;
  const image = resolveOgCover(page.data.cover, `/og/blog/${slug}`);
  const ogImages = [{ url: image, width: 1200, height: 630, alt: page.data.title }];

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: { canonical: page.url },
    openGraph: {
      type: 'article',
      locale: 'en_CA',
      siteName: 'Rajkumar Neupane',
      title: page.data.title,
      description: page.data.description ?? undefined,
      url: page.url,
      images: ogImages,
      publishedTime: date?.toISOString(),
      modifiedTime: modified?.toISOString(),
      authors: [author.url],
      tags: page.data.tags ?? undefined,
    },
    twitter: {
      card: 'summary_large_image',
      site: twitterHandle,
      creator: twitterHandle,
      title: page.data.title,
      description: page.data.description ?? undefined,
      images: [image],
    },
  };
}
