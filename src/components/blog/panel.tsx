'use client';

import { ChevronDown, ListTree } from 'lucide-react';
import { useState } from 'react';
import { TOCScrollArea, useTOCItems } from '@fumadocs/base-ui/components/toc';
import { TOCItem, TOCItems } from '@fumadocs/base-ui/components/toc/default';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@fumadocs/base-ui/components/ui/collapsible';
import { cn } from '@/lib/cn';

const buttonClass =
  'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-[0.96]';

/** Compact w-fit floating "On this page" pill shown only on blog posts that have headings. */
export function BlogPanel() {
  const items = useTOCItems();
  const [open, setOpen] = useState(false);

  if (items.length === 0) return null;

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={cn(
        'fixed bottom-[calc(var(--ds-tabs-height,57px)+0.625rem+env(safe-area-inset-bottom,0px))] left-1/2 z-40 -translate-x-1/2 rounded-lg bg-popover p-1 text-xs shadow-md ring-1 ring-foreground/10 sm:bottom-4 dark:ring-white/12',
        open ? 'w-[min(320px,calc(100%-1.5rem))]' : 'w-fit max-w-[calc(100%-1.5rem)]',
      )}
    >
      <CollapsibleContent>
        <TOCScrollArea className="max-h-[min(420px,calc(100vh-9rem))] pb-1">
          <TOCItems>
            {items.map((item) => (
              <TOCItem key={item.url} item={item} onClick={() => setOpen(false)} />
            ))}
          </TOCItems>
        </TOCScrollArea>
      </CollapsibleContent>
      <CollapsibleTrigger
        className={cn(
          buttonClass,
          'w-full justify-between text-foreground',
        )}
      >
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <ListTree className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">On this page</span>
        </span>
        <ChevronDown
          className={cn(
            'size-3.5 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </CollapsibleTrigger>
    </Collapsible>
  );
}
