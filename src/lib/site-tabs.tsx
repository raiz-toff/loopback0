import { getLayoutTabs, type LayoutTab } from '@fumadocs/base-ui/layouts/shared';
import { source } from './source';

function neutralIcon(icon: React.ReactNode) {
  return (
    <div className="size-full rounded-sm border border-border bg-muted/60 p-1 text-foreground md:-m-1 md:size-6 md:p-[3px] [&_svg]:size-full">
      {icon}
    </div>
  );
}

export function getSiteTabs(): LayoutTab[] {
  return getLayoutTabs(source.getPageTree(), {
    transform(option) {
      if (option.unlisted || option.url === '/docs/ccna-labs') return null;
      return option.icon
        ? { ...option, icon: neutralIcon(option.icon) }
        : option;
    },
  });
}
