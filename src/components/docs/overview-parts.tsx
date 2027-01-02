import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

/** One card in an overview grid. */
export interface OverviewItem {
  label: string;
  headline: string;
  detail?: string;
  visual: ReactNode;
  href?: string;
  links?: { label: string; href: string }[];
  tag?: string;
  muted?: boolean;
}

export function OverviewPicture({
  src,
  srcDark,
  alt,
  muted,
  eager,
  lead,
}: {
  src: string;
  srcDark?: string;
  alt: string;
  muted?: boolean;
  eager?: boolean;
  lead?: boolean;
}) {
  const isSvg = src.endsWith('.svg');
  const isDarkSvg = Boolean(srcDark?.endsWith('.svg'));
  const shouldPreload = Boolean(lead) && !isSvg;
  const mutedClass = muted ? 'opacity-80 grayscale-[35%]' : '';
  return (
    <>
      <Image
        src={src}
        alt={alt}
        width={1200}
        height={630}
        preload={shouldPreload}
        loading={shouldPreload ? undefined : eager || lead ? 'eager' : undefined}
        fetchPriority={lead ? 'high' : undefined}
        sizes="(min-width: 640px) 340px, 86vw"
        unoptimized={isSvg}
        className={`aspect-[1200/630] w-full bg-white object-cover ${mutedClass} ${
          srcDark ? 'dark:hidden' : ''
        }`}
      />
      {srcDark ? (
        <Image
          src={srcDark}
          alt={alt}
          width={1200}
          height={630}
          loading={eager || lead ? 'eager' : undefined}
          sizes="(min-width: 640px) 340px, 86vw"
          unoptimized={isDarkSvg}
          className={`hidden aspect-[1200/630] w-full bg-background object-cover dark:block ${mutedClass}`}
        />
      ) : null}
    </>
  );
}

/** Section heading inside an overview page (Geist Serif). */
export function OverviewHeading({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <h2 id={id} className="heading-serif mt-10 mb-0 text-2xl text-foreground">
      {children}
    </h2>
  );
}

function CardBody({ item }: { item: OverviewItem }) {
  const external = Boolean(item.href?.startsWith('http'));
  return (
    <>
      <div className="border-b border-border">{item.visual}</div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`font-medium ${
              item.muted ? 'text-muted-foreground' : 'text-foreground'
            }`}
          >
            {item.label}
            {external ? (
              <span aria-hidden className="ml-1 text-muted-foreground">
                ↗
              </span>
            ) : null}
          </span>
          {item.tag ? (
            <Badge
              variant={item.muted ? 'muted' : 'secondary'}
              className="font-mono"
            >
              {item.tag}
            </Badge>
          ) : null}
        </div>
        <h3 className="heading-serif mt-1.5 text-lg leading-snug text-balance text-card-foreground group-hover:underline group-hover:underline-offset-4">
          {item.headline}
        </h3>
        {item.detail ? (
          <p className="mt-1.5 text-xs/relaxed text-muted-foreground">
            {item.detail}
          </p>
        ) : null}
        {item.links ? (
          <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-xs [&:not(:first-child)]:mt-4">
            {item.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                {l.label}
              </Link>
            ))}
          </p>
        ) : null}
      </div>
    </>
  );
}

const CARD_CLASS =
  'h-full gap-0 py-0 no-underline transition-shadow hover:ring-foreground/25 dark:hover:ring-white/25';

export function OverviewGrid({ items }: { items: OverviewItem[] }) {
  return (
    <ul className="not-prose mt-6 grid list-none gap-4 p-0 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.headline}>
          {item.href ? (
            item.href.startsWith('http') ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full no-underline"
              >
                <Card className={CARD_CLASS}>
                  <CardBody item={item} />
                </Card>
              </a>
            ) : (
              <Link href={item.href} className="group block h-full no-underline">
                <Card className={CARD_CLASS}>
                  <CardBody item={item} />
                </Card>
              </Link>
            )
          ) : (
            <Card className={CARD_CLASS}>
              <CardBody item={item} />
            </Card>
          )}
        </li>
      ))}
    </ul>
  );
}

export function OverviewPoints({
  items,
}: {
  items: { title: string; text: string }[];
}) {
  return (
    <ul className="not-prose mt-4 grid list-none gap-3 p-0 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.title}>
          <Card size="sm" className="h-full px-4">
            <p className="text-sm font-medium text-card-foreground">
              {item.title}
            </p>
            <p className="text-xs/relaxed text-muted-foreground">{item.text}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function OverviewFacts({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <Card className="not-prose mt-4 py-0">
      <dl className="divide-y divide-border text-xs/relaxed">
        {items.map((item) => (
          <div
            key={item.label}
            className="grid grid-cols-[7.5rem_1fr] gap-4 px-4 py-2.5 sm:grid-cols-[10rem_1fr]"
          >
            <dt className="font-mono text-muted-foreground">{item.label}</dt>
            <dd className="text-card-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 hover:[&_a]:decoration-foreground">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function OverviewPages({
  items,
}: {
  items: { title: string; description: string; href: string }[];
}) {
  return (
    <ul className="not-prose mt-4 grid list-none gap-3 p-0 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="group block h-full no-underline">
            <Card
              size="sm"
              className="h-full px-4 transition-colors hover:bg-muted/60"
            >
              <p className="flex items-center justify-between gap-2 text-sm font-medium text-card-foreground group-hover:underline group-hover:underline-offset-4">
                {item.title}
                <span
                  aria-hidden
                  className="text-muted-foreground transition-transform group-hover:translate-x-0.5"
                >
                  →
                </span>
              </p>
              <p className="text-xs/relaxed text-muted-foreground">
                {item.description}
              </p>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OverviewHero({
  identity,
  lead,
  visual,
  actions,
  note,
}: {
  identity?: ReactNode;
  lead?: ReactNode;
  visual?: ReactNode;
  actions?: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="not-prose">
      {identity ? <div className="mb-4">{identity}</div> : null}
      {lead ? (
        <p className="text-[15px] leading-relaxed text-foreground">{lead}</p>
      ) : null}
      {visual ? (
        <div className="mt-5 overflow-hidden rounded-lg ring-1 ring-foreground/10 dark:ring-white/10">
          {visual}
        </div>
      ) : null}
      {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
      {note ? (
        <Card size="sm" className="mt-5 border-l-2 border-l-foreground px-4">
          <p className="text-xs/relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline">
            {note}
          </p>
        </Card>
      ) : null}
    </div>
  );
}

export interface OverviewStoryStep {
  text: ReactNode;
  href?: string;
  page?: string;
}

export function OverviewStory({ steps }: { steps: OverviewStoryStep[] }) {
  return (
    <Card
      aria-labelledby="long-story-short"
      className="not-prose mt-8 px-4 sm:px-5"
    >
      <h2 id="long-story-short" className="heading-serif text-lg text-foreground">
        Long story short
      </h2>
      <ol className="list-none divide-y divide-border p-0">
        {steps.map((step, i) => (
          <li
            key={i}
            className="grid grid-cols-[1.5rem_1fr] gap-x-2 py-2.5 first:pt-0 last:pb-0"
          >
            <span
              aria-hidden
              className="pt-0.5 font-mono text-xs text-muted-foreground tabular-nums"
            >
              {i + 1}
            </span>
            <div className="sm:flex sm:items-baseline sm:justify-between sm:gap-4">
              <p className="text-sm leading-relaxed text-card-foreground">
                {step.text}
              </p>
              {step.href ? (
                <Link
                  href={step.href}
                  className="mt-1 inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium whitespace-nowrap text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground sm:mt-0"
                >
                  {step.page}
                  <span aria-hidden>→</span>
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
