import { getPageImage, getPageMarkdownUrl, isOverviewPage, source } from '@/lib/source';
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
import { createRelativeLink } from '@fumadocs/base-ui/mdx';
import { author, githubFileUrl, githubIssueUrl, siteUrl } from '@/lib/shared';
import { WEBSITE_ID, jsonLd, personRef } from '@/lib/person-schema';
import { resolveOgCover, twitterHandle } from '@/lib/site-metadata';
import { Topology } from '@/components/docs/topology';
import { AskAiPageButton } from '@/components/docs/ask-ai-panel';
import { LABS_OVERVIEW_TOC } from '@/components/docs/labs-overview';
import { LabSteps } from '@/components/docs/lab-steps';
import { ReadingStripe } from '@/components/reading-stripe';
import { CautionFrame } from '@/components/docs/hazard';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Lightbox } from '@fumadocs/base-ui/components/image-zoom';
import { PageComments } from '@/components/comments/page-comments';
import { Backlinks } from '@/components/backlinks';
import { RelatedPages } from '@/components/related-pages';
import { getBacklinks } from '@/lib/backlinks';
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
  // Overview pages (a folder's index with pages under it) list items rather than tell one: no
  // reading progress there.
  const isOverview = isOverviewPage(page);
  const isSectionRoot = page.url === '/docs/labs' || page.url === '/docs/projects';
  const showRelated = page.slugs.length >= 2 && !isOverview;
  const covers = page.data.covers ?? [];
  const built = page.data.date
    ? new Date(page.data.date).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    : null;

  // "Updated" only for a real edit after the public history began (lib/related.ts).
  const updated =
    isLab && isRealUpdate(page.data.date ? new Date(page.data.date) : undefined, page.data.lastModified, HISTORY_START) && page.data.lastModified
      ? page.data.lastModified.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
      : null;
  const candidates = showRelated ? relatedCandidates() : [];
  const self = candidates.find((c) => c.url === page.url);
  const related = self ? relatedPages(self, candidates) : [];
  const backlinks = showRelated ? await getBacklinks(page.url) : [];

  // Structured data: SoftwareSourceCode on top-level project pages, CollectionPage on
  // section/series overviews, TechArticle on labs and sub-pages, plus a valid BreadcrumbList.
  const abs = (path: string) => new URL(path, siteUrl).toString();
  const published = page.data.date ? new Date(page.data.date) : undefined;
  const modified = page.data.lastModified ?? published;
  const resolvedImage = resolveOgCover(page.data.cover, getPageImage(page).url);
  const PROJECT_REPOS: Record<string, { repo: string; lang: string[]; license?: string }> = {
    '/docs/projects/marrow': {
      repo: 'https://github.com/raiz-toff/Marrow',
      lang: ['TypeScript'],
      license: 'https://opensource.org/license/mit',
    },
    '/docs/projects/milewage': {
      repo: 'https://github.com/raiz-toff/Milewage',
      lang: ['Kotlin', 'TypeScript'],
      license: 'https://www.gnu.org/licenses/agpl-3.0.html',
    },
    '/docs/projects/tunit': {
      repo: 'https://github.com/raiz-toff/tunit',
      lang: ['Go'],
    },
    '/docs/projects/comma': {
      repo: 'https://github.com/raiz-toff/Comma',
      lang: ['TypeScript', 'Kotlin', 'JavaScript'],
      license: 'https://opensource.org/license/mit',
    },
  };
  const projectMeta = PROJECT_REPOS[page.url];
  const primaryEntity = projectMeta
    ? {
        '@type': 'SoftwareSourceCode',
        name: page.data.title,
        description: page.data.description ?? undefined,
        url: abs(page.url),
        image: abs(resolvedImage),
        codeRepository: projectMeta.repo,
        programmingLanguage: projectMeta.lang,
        ...(projectMeta.license ? { license: projectMeta.license } : {}),
        datePublished: published?.toISOString(),
        dateModified: modified?.toISOString(),
        keywords: tags.length > 0 ? tags.join(', ') : undefined,
        author: personRef,
        isPartOf: { '@id': WEBSITE_ID },
      }
    : isOverview
      ? {
          '@type': 'CollectionPage',
          name: page.data.title,
          description: page.data.description ?? undefined,
          url: abs(page.url),
          image: abs(resolvedImage),
          inLanguage: 'en-CA',
          author: personRef,
          isPartOf: { '@id': WEBSITE_ID },
        }
      : {
          '@type': 'TechArticle',
          headline: page.data.title,
          description: page.data.description ?? undefined,
          url: abs(page.url),
          mainEntityOfPage: abs(page.url),
          image: abs(resolvedImage),
          inLanguage: 'en-CA',
          datePublished: published?.toISOString(),
          dateModified: modified?.toISOString(),
          keywords: tags.length > 0 ? tags.join(', ') : undefined,
          author: personRef,
          publisher: personRef,
          isPartOf: { '@id': WEBSITE_ID },
        };

  const trail = [
    { name: 'Home', url: '/' },
    ...params.slug
      .map((_, i) => source.getPage(params.slug.slice(0, i + 1)))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({ name: p.data.title, url: p.url })),
  ];
  const docJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      primaryEntity,
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map((crumb, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: crumb.name,
          item: abs(crumb.url),
        })),
      },
    ],
  };

  const pageToc = page.url === '/docs/labs' ? LABS_OVERVIEW_TOC : page.data.toc;

  return (
    <DocsPage toc={pageToc} full={page.data.full}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(docJsonLd) }} />
      {isLab && !isOverview ? <ReadingStripe wide /> : null}
      {isSectionRoot ? (
        <div className="pb-2">
          <DocsTitle className="heading-serif text-3xl font-normal text-foreground">
            {page.data.title}
          </DocsTitle>
          <DocsDescription className="mt-1.5 mb-0 text-sm leading-relaxed text-muted-foreground">
            {page.data.description}
          </DocsDescription>
        </div>
      ) : (
        <>
          <DocsTitle>{page.data.title}</DocsTitle>
          <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
        </>
      )}
      {isLab && (built || updated || tags.length > 0) ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-xs text-muted-foreground tabular-nums">
          {built ? <span>Built {built}</span> : null}
          {updated ? <span className="text-foreground">· Updated {updated}</span> : null}
          {tags.map((tag) => (
            <Badge key={tag} variant="outline" className="font-mono">
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}
      {covers.length > 0 ? (
        <Card size="sm" className="not-prose mt-1">
          <CardContent>
            <ul className="grid gap-x-6 gap-y-1.5 text-xs/relaxed sm:grid-cols-2">
              {covers.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
      {page.data.outcome ? (
        <Card size="sm" className="not-prose mt-1">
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
      <hr className="border-border" />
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
        <AskAiPageButton />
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
      {showRelated ? (
        <aside aria-label="Related pages and comments" className="contents">
          <Backlinks items={backlinks} className="mt-10" />
          <RelatedPages items={related} className="mt-10" />
          {isLab ? <PageComments page={page.url} className="mt-10" /> : null}
        </aside>
      ) : null}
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

  const isOverview = isOverviewPage(page);
  const imageUrl = resolveOgCover(page.data.cover, getPageImage(page).url);
  const published = page.data.date ? new Date(page.data.date) : undefined;
  const modified = page.data.lastModified ?? published;

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: { canonical: page.url },
    openGraph: isOverview
      ? {
          type: 'website',
          locale: 'en_CA',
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
        }
      : {
          type: 'article',
          locale: 'en_CA',
          siteName: 'Rajkumar Neupane',
          title: page.data.title,
          description: page.data.description,
          url: page.url,
          publishedTime: published?.toISOString(),
          modifiedTime: modified?.toISOString(),
          authors: [author.url],
          tags: page.data.tags ?? undefined,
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
      site: twitterHandle,
      creator: twitterHandle,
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
