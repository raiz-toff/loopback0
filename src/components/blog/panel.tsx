'use client';

import { ChevronDown, ShareIcon } from 'lucide-react';
import { useState } from 'react';
import { TOCScrollArea, useTOCItems } from '@fumadocs/base-ui/components/toc';
import { TOCItem, TOCItems } from '@fumadocs/base-ui/components/toc/default';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@fumadocs/base-ui/components/ui/collapsible';
import { useCopyButton } from '@fumadocs/base-ui/utils/use-copy-button';
import { cn } from '@/lib/cn';

const buttonClass =
  'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-[0.96]';

/** Floating translucent Mira Table of Contents & Share bar on blog posts. */
export function BlogPanel() {
  const items = useTOCItems();
  const [open, setOpen] = useState(false);
  const [shared, onShare] = useCopyButton(() =>
    navigator.share
      ? navigator.share({ title: document.title, url: location.href })
      : navigator.clipboard.writeText(location.href),
  );

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="fixed bottom-3 left-1/2 z-20 w-full max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-lg bg-popover p-1 text-xs shadow-md ring-1 ring-foreground/10 backdrop-blur-md sm:bottom-4 sm:max-w-[380px] dark:ring-white/12"
    >
      <CollapsibleContent>
        <TOCScrollArea className="max-h-[min(560px,calc(100vh-7.5rem))]">
          <TOCItems>
            {items.map((item) => (
              <TOCItem key={item.url} item={item} onClick={() => setOpen(false)} />
            ))}
          </TOCItems>
        </TOCScrollArea>
      </CollapsibleContent>
      <div className="flex flex-row gap-1.5">
        {items.length > 0 && (
          <CollapsibleTrigger className={cn(buttonClass, 'min-w-0 text-foreground')}>
            <span className="truncate">On this page</span>
            <ChevronDown
              className={cn(
                'size-3.5 shrink-0 text-muted-foreground transition-transform',
                open && 'rotate-180',
              )}
            />
          </CollapsibleTrigger>
        )}
        <button
          type="button"
          className={cn(buttonClass, 'ms-auto text-muted-foreground')}
          onClick={onShare}
        >
          <ShareIcon className="size-3.5 shrink-0" />
          {shared ? 'Copied' : 'Share'}
        </button>
      </div>
    </Collapsible>
  );
}
