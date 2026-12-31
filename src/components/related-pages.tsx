import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import type { RelatedCandidate } from '@/lib/related';

/**
 * "Related" list for the end of a post or lab: up to three rows inside a
 * pure-neutral Mira Card with compact 4.3px kind badges.
 */
export function RelatedPages({
  items,
  className,
}: {
  items: RelatedCandidate[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <nav
      aria-labelledby="related-heading"
      className={cn('not-prose flex flex-col gap-2.5', className)}
    >
      <h2 id="related-heading" className="heading-serif text-xl text-foreground">
        Related
      </h2>
      <Card className="py-0">
        <ul className="flex flex-col divide-y divide-border">
          {items.map((item) => (
            <li key={item.url}>
              <Link
                href={item.url}
                className="group flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-muted/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
                    {item.title}
                  </span>
                  <Badge variant="outline" className="font-mono">
                    {item.kind}
                  </Badge>
                </div>
                {item.description ? (
                  <span className="line-clamp-1 text-xs/relaxed text-muted-foreground">
                    {item.description}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </nav>
  );
}
