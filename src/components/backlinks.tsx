import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import type { BacklinkItem } from '@/lib/backlinks';

/**
 * "Referenced in" backlinks list showing published posts, labs, and project
 * docs that explicitly link to the current page.
 */
export function Backlinks({
  items,
  className,
}: {
  items: BacklinkItem[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <nav
      aria-labelledby="backlinks-heading"
      className={cn('not-prose flex flex-col gap-2.5', className)}
    >
      <h2 id="backlinks-heading" className="font-mono text-xs font-medium text-muted-foreground">
        Referenced in ({items.length})
      </h2>
      <Card className="py-0">
        <ul className="flex flex-col divide-y divide-border">
          {items.map((item) => (
            <li key={item.url}>
              <Link
                href={item.url}
                className="group flex items-center justify-between gap-2 px-4 py-2.5 transition-colors hover:bg-muted/60"
              >
                <span className="text-sm font-medium text-foreground group-hover:text-link group-hover:underline group-hover:underline-offset-4">
                  {item.title}
                </span>
                <Badge variant="outline" className="font-mono">
                  {item.kind}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </nav>
  );
}
