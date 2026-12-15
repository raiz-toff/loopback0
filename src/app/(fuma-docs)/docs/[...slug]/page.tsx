import { getPageImage, getPageMarkdownUrl, source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  EditOnGitHub,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from '@/components/docs/docs-variant';
import { notFound } from 'next/navigation';
import { CheckIcon } from 'lucide-react';
import { getMDXComponents } from '@/components/docs/mdx';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { createRelativeLink } from '@fumadocs/base-ui/mdx';
import { githubFileUrl, githubIssueUrl, siteUrl } from '@/lib/shared';
import { WEBSITE_ID, jsonLd, personRef } from '@/lib/person-schema';
import { Topology } from '@/components/docs/topology';
import { LabSteps } from '@/components/docs/lab-steps';
import { ReadingStripe } from '@/components/reading-stripe';
import { CautionFrame } from '@/components/docs/hazard';
import { Lightbox } from '@fumadocs/base-ui/components/image-zoom';
import { PageComments } from '@/components/comments/page-comments';
import { RelatedPages } from '@/components/related-pages';
import { isRealUpdate, relatedPages } from '@/lib/related';
import { HISTORY_START, relatedCandidates } from '@/lib/related-data';
export default async function Page(props: PageProps<'/docs/[...slug]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;
  const topology = page.data.topology;
  // Lab pages open with a facts line (build date, tags) and, when the
  // frontmatter lists `covers`, a checklist of what the lab covers.
  const isLab = page.slugs[0] === 'labs' || page.slugs[0] === 'ccna-labs';
  const tags = page.data.tags ?? [];
  // Overview pages (a folder's index with pages under it) list labs rather than tell one: no
  // reading progress there.
  const isOverview =
    page.path.endsWith('index.mdx') && source.getPages().some((p) => p.url.startsWith(`${page.url}/`));
  const covers = page.data.covers ?? [];
  const built = page.data.date
    ? new Date(page.data.date).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    : null;

  // "Updated" only for a real edit after the public history began (lib/related.ts).
  const updated =
    isLab && isRealUpdate(page.data.date ? new Date(page.data.date) : undefined, page.data.lastModified, HISTORY_START) && page.data.lastModified
      ? page.data.lastModified.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
      : null;
  const candidates = isLab ? relatedCandidates() : [];
  const self = candidates.find((c) => c.url === page.url);
  const related = self ? relatedPages(self, candidates) : [];

  // TechArticle + BreadcrumbList, authored by the site's one Person (lib/person-schema.ts).
  const abs = (path: string) => new URL(path, siteUrl).toString();
  const published = page.data.date ? new Date(page.data.date) : undefined;
  const modified = page.data.lastModified ?? published;
  const trail = params.slug
    .map((_, i) => source.getPage(params.slug.slice(0, i + 1)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const docJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: page.data.title,
        description: page.data.description ?? undefined,
        url: abs(page.url),
        mainEntityOfPage: abs(page.url),
        image: abs(getPageImage(page).url),
        datePublished: published?.toISOString(),
        dateModified: modified?.toISOString(),
        keywords: tags.length > 0 ? tags.join(', ') : undefined,
        author: personRef,
        publisher: personRef,
        isPartOf: { '@id': WEBSITE_ID },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map((p) => ({ name: p.data.title, url: p.url })).map(
          (crumb, i) => ({ '@type': 'ListItem', position: i + 1, name: crumb.name, item: abs(crumb.url) }),
        ),
      },
    ],
  };

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(docJsonLd) }} />
      {isLab && !isOverview ? <ReadingStripe /> : null}
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      {isLab && (built || updated || tags.length > 0) ? (
        // facts line: when the lab was built and what it touches
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-fd-muted-foreground">
          {built ? <span>Built {built}</span> : null}
          {updated ? <span className="text-fd-foreground">· Updated {updated}</span> : null}
          {tags.map((tag) => (
            <span key={tag} className="rounded-md border border-fd-border bg-fd-card px-2 py-0.5 font-mono text-[11px]">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      {covers.length > 0 ? (
        <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {covers.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckIcon className="mt-0.5 size-4 shrink-0 text-fd-primary" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <hr className="border-fd-border" />
      <DocsBody>
        {page.data.construction ? (
          <CautionFrame title="This section is being built.">
            {typeof page.data.construction === 'string'
              ? page.data.construction
              : 'Labs land here as they are written. Check back soon.'}
          </CautionFrame>
        ) : null}
        {topology ? (
          <Topology
            src={topology}
            title={`${page.data.title} — Topology`}
            madeWithMarrow={page.data.marrowNote ?? undefined}
          />
        ) : null}
        <Lightbox>
        <MDX
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
            // Lab guides: numbered steps the reader can tick off as they work.
            ...(isLab ? { ol: LabSteps } : {}),
          })}
        />
        </Lightbox>
      </DocsBody>
      <aside aria-label="Page actions" className="mt-8 flex flex-row flex-wrap items-center gap-2 border-t pt-6">
        <EditOnGitHub href={githubFileUrl(`content/docs/${page.path}`, 'edit')} />
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={githubFileUrl(`content/docs/${page.path}`)}
        />
        <a
          href={githubIssueUrl(page.data.title, page.url)}
          target="_blank"
          rel="noreferrer noopener"
          className="text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground"
        >
          Report an issue
        </a>
      </aside>
      {(isLab ? (
        <aside aria-label="Related pages and comments" className="contents">
          <RelatedPages items={related} className="mt-10" />
          <PageComments page={page.url} className="mt-10" />
        </aside>
      ) : null)}
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: PageProps<'/docs/[...slug]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const imageUrl = page.data.cover ?? getPageImage(page).url;

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: { canonical: page.url },
    openGraph: {
      type: 'article',
      siteName: 'Rajkumar Neupane',
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: page.data.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.data.title,
      description: page.data.description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: page.data.title,
        },
      ],
    },
  };
}
