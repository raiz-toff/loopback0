import Link from 'next/link';
import Image from 'next/image';
import type { TOCItemType } from 'fumadocs-core/toc';
import { TOCProvider } from '@fumadocs/base-ui/components/toc';
import { ChevronLeftIcon, ChevronRightIcon, CornerLeftUpIcon, TagIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { SignalRail } from '@/components/ui/signal-rail';
import { cn } from '@/lib/cn';
import type { BlogAuthor, BlogPost, BlogTag } from '@/lib/blog-posts';
import { BlogPanel } from './panel';

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

const T568B = ['#F1EBDE', '#D9711F', '#F1EBDE', '#2B5799', '#F1EBDE', '#2E7D46', '#F1EBDE', '#63452E'];

/** Kept for legacy MDX references; hidden in UI except ReadingStripe. */
export function BrandStripe({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div data-conductor-stripe aria-hidden {...props} className={cn('flex h-[3px] w-full', className)}>
      {T568B.map((color, i) => (
        <span key={i} className="flex-1" style={{ backgroundColor: color }} />
      ))}
    </div>
  );
}

export function BlogCards({ posts, className, ...props }: ComponentProps<'div'> & { posts: BlogPost[] }) {
  return (
    <div {...props} className={cn('grid grid-cols-1 gap-3 sm:grid-cols-2', className)}>
      {posts.map((post) => (
        <BlogCard key={post.url} post={post} />
      ))}
    </div>
  );
}

export function BlogCard({ post, className }: { post: BlogPost; className?: string }) {
  return (
    <Link href={post.url} className={cn('group block h-full', className)}>
      <Card className="h-full gap-0 py-0 transition-shadow hover:ring-foreground/25 dark:hover:ring-white/25">
        <CardCover post={post} sizes="(min-width: 640px) 50vw, 100vw" />
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="heading-serif text-lg leading-snug text-balance text-foreground group-hover:underline group-hover:underline-offset-4">
            {post.title}
          </h3>
          <p className="line-clamp-2 text-xs/relaxed text-muted-foreground empty:hidden">
            {post.description}
          </p>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {post.tags.slice(0, 3).map((tag) => (
                <Badge key={tag.slug} variant="outline" className="font-mono">
                  {tag.name}
                </Badge>
              ))}
            </div>
          )}
          <CardMeta post={post} className="mt-auto pt-3" />
        </div>
      </Card>
    </Link>
  );
}

/** Newest post, laid out wide inside a pure-neutral Mira Card. */
export function BlogFeaturedCard({ post }: { post: BlogPost }) {
  return (
    <Link href={post.url} className="group block">
      <Card className="grid gap-0 py-0 transition-shadow hover:ring-foreground/25 md:grid-cols-[1.2fr_1fr] dark:hover:ring-white/25">
        <CardCover
          post={post}
          sizes="(min-width: 768px) 460px, 100vw"
          className="md:aspect-auto md:h-full md:min-h-[220px]"
          eager
        />
        <div className="flex flex-col justify-between gap-3 p-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="default">Latest</Badge>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {post.date ? <BlogDate date={post.date} /> : null}
                {post.minutes ? ` · ${post.minutes} min` : ''}
              </span>
            </div>
            <h2 className="heading-serif text-2xl leading-snug text-balance text-foreground group-hover:underline group-hover:underline-offset-4">
              {post.title}
            </h2>
            <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground empty:hidden">
              {post.description}
            </p>
          </div>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {post.tags.slice(0, 4).map((tag) => (
                <Badge key={tag.slug} variant="outline" className="font-mono">
                  {tag.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}

function CardCover({
  post,
  sizes,
  className,
  eager,
}: {
  post: BlogPost;
  sizes: string;
  className?: string;
  eager?: boolean;
}) {
  if (post.image) {
    if (post.imageDark) {
      return (
        <>
          <Image
            src={post.image}
            alt=""
            width={1200}
            height={630}
            sizes={sizes}
            loading={eager ? 'eager' : undefined}
            unoptimized={post.image.startsWith('http')}
            className={cn('aspect-video w-full bg-muted object-cover dark:hidden', className)}
          />
          <Image
            src={post.imageDark}
            alt=""
            width={1200}
            height={630}
            sizes={sizes}
            loading={eager ? 'eager' : undefined}
            unoptimized={post.imageDark.startsWith('http')}
            className={cn('hidden aspect-video w-full bg-muted object-cover dark:block', className)}
          />
        </>
      );
    }
    return (
      <Image
        src={post.image}
        alt=""
        width={1200}
        height={630}
        sizes={sizes}
        loading={eager ? 'eager' : undefined}
        unoptimized={post.image.startsWith('http')}
        className={cn('aspect-video w-full bg-muted object-cover', className)}
      />
    );
  }
  return (
    <div className={cn('flex aspect-video w-full items-center justify-center bg-muted', className)}>
      <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
        {post.slug}
      </span>
    </div>
  );
}

function CardMeta({ post, className }: { post: BlogPost; className?: string }) {
  return (
    <div className={cn('flex flex-row items-center gap-2 text-xs', className)}>
      {post.authors.map(
        (author) =>
          author.image && (
            <Image
              key={author.name}
              src={author.image}
              alt={author.name}
              title={author.name}
              width={20}
              height={20}
              className="size-5 rounded-sm object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            />
          ),
      )}
      <span className="ms-auto flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
        {post.date && <BlogDate date={post.date} />}
        {post.minutes !== undefined && (
          <>
            <span aria-hidden className="text-muted-foreground/40">·</span>
            <span>{post.minutes} min</span>
          </>
        )}
      </span>
    </div>
  );
}

export interface BlogPageProps extends ComponentProps<'article'> {
  toc?: TOCItemType[];
}

export function BlogPage({ toc, className, ...props }: BlogPageProps) {
  const hasToc = Boolean(toc && toc.length > 0);
  const article = (
    <SignalRail>
      <article
        {...props}
        className={cn(
          'flex w-full flex-1 flex-col gap-6 px-4 pt-8 pb-12 sm:px-7 sm:pt-11',
          hasToc && 'pb-20',
          className,
        )}
      />
    </SignalRail>
  );
  if (!hasToc || !toc) return article;

  return (
    <TOCProvider toc={toc}>
      {article}
      <BlogPanel />
    </TOCProvider>
  );
}

export function BlogHeader(props: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cn('flex flex-col items-start gap-2.5 text-foreground', props.className)}
    />
  );
}

export function BlogBackLink({ children = 'Back to blog', ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground',
        props.className,
      )}
    >
      <CornerLeftUpIcon className="size-3.5" />
      {children}
    </Link>
  );
}

export function BlogTitle(props: ComponentProps<'h1'>) {
  return (
    <h1
      {...props}
      className={cn('heading-serif text-3xl text-balance text-foreground', props.className)}
    />
  );
}

export function BlogDescription(props: ComponentProps<'p'>) {
  return (
    <p
      {...props}
      className={cn('text-sm leading-relaxed text-muted-foreground empty:hidden', props.className)}
    />
  );
}

export function BlogAuthors({ authors, className, ...props }: ComponentProps<'div'> & { authors: BlogAuthor[] }) {
  return (
    <div {...props} className={cn('flex flex-row flex-wrap gap-x-6 gap-y-2', className)}>
      {authors.map((author) => {
        const content = (
          <>
            {author.image && (
              <Image
                src={author.image}
                alt=""
                width={24}
                height={24}
                className="size-6 rounded-sm object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
              />
            )}
            <span className="flex flex-col leading-tight">
              <span className="font-medium">{author.name}</span>
              {author.title && <span className="text-xs text-muted-foreground">{author.title}</span>}
            </span>
          </>
        );

        return author.url ? (
          <a
            key={author.name}
            href={author.url}
            className="inline-flex items-center gap-2 text-sm transition-colors hover:underline"
          >
            {content}
          </a>
        ) : (
          <span key={author.name} className="inline-flex items-center gap-2 text-sm">
            {content}
          </span>
        );
      })}
    </div>
  );
}

export function BlogTags({ tags, className, ...props }: ComponentProps<'div'> & { tags: BlogTag[] }) {
  if (tags.length === 0) return null;

  return (
    <div {...props} className={cn('flex flex-row flex-wrap items-center gap-1.5', className)}>
      <TagIcon className="size-3.5 text-muted-foreground" />
      {tags.map((tag) => (
        <Link key={tag.slug} href={tag.url}>
          <Badge variant="outline" className="font-mono hover:bg-muted">
            {tag.name}
          </Badge>
        </Link>
      ))}
    </div>
  );
}

export function BlogDate({ date, ...props }: Omit<ComponentProps<'time'>, 'children'> & { date: Date | string }) {
  const value = new Date(date);
  return (
    <time dateTime={value.toISOString()} {...props}>
      {dateFormat.format(value)}
    </time>
  );
}

export function BlogBody(props: ComponentProps<'div'>) {
  return <div {...props} className={cn('prose min-w-0', props.className)} />;
}

export function BlogPostNav({
  newer,
  older,
  className,
  ...props
}: ComponentProps<'nav'> & { newer?: BlogPost; older?: BlogPost }) {
  if (!newer && !older) return null;

  return (
    <nav {...props} className={cn('grid gap-2.5 sm:grid-cols-2', className)}>
      {newer && (
        <PostLink post={newer}>
          <ChevronLeftIcon className="size-3.5 rtl:rotate-180" />
          Newer post
        </PostLink>
      )}
      {older && (
        <PostLink post={older} className="sm:col-start-2 sm:items-end">
          Older post
          <ChevronRightIcon className="size-3.5 rtl:rotate-180" />
        </PostLink>
      )}
    </nav>
  );
}

function PostLink({ post, className, children }: { post: BlogPost; className?: string; children: ReactNode }) {
  return (
    <Link href={post.url} className="group block">
      <Card
        size="sm"
        className={cn(
          'h-full gap-1 px-3.5 transition-colors hover:bg-muted/60',
          className,
        )}
      >
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
          {children}
        </span>
        <span className="text-sm font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
          {post.title}
        </span>
      </Card>
    </Link>
  );
}

export function BlogTagCards({
  tags,
  className,
  ...props
}: ComponentProps<'div'> & { tags: (BlogTag & { count: number })[] }) {
  return (
    <div {...props} className={cn('grid grid-cols-2 gap-2 sm:grid-cols-3', className)}>
      {tags.map((tag) => (
        <Link key={tag.slug} href={tag.url} className="group block">
          <Card
            size="sm"
            className="flex-row items-center gap-2 px-3 py-2 transition-colors hover:bg-muted/60"
          >
            <TagIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate font-mono text-xs font-medium text-foreground group-hover:underline">
              {tag.name}
            </span>
            <span className="ms-auto font-mono text-xs text-muted-foreground tabular-nums">
              {tag.count}
            </span>
          </Card>
        </Link>
      ))}
    </div>
  );
}
