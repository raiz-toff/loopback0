import { getLayoutTabs, type LayoutTab } from '@fumadocs/base-ui/layouts/shared';
import { source } from './source';

// Section switcher shown at the top of the docs sidebar: Labs, Projects and CCNA Labs from the
// docs tree. Blog is not a docs section; the site's top bar links to it.
// Colours follow the coloured section icons on the Fumadocs docs site.
const TAB_COLORS: Record<string, string> = {
  '/docs/labs': '#f59e0b', // amber / gold
  '/docs/projects': '#3b82f6', // blue
  '/docs/ccna-labs': '#06b6d4', // cyan
};

function tinted(icon: React.ReactNode, color: string) {
  return (
    <div
      // The switcher gives icons a 36px box on phones but only 16px from md up.
      // On desktop the badge is a fixed 24px that overflows that box through
      // negative margins, so the glyph stays 16px instead of shrinking to a dot.
      className="size-full rounded-md border p-1 md:-m-1 md:size-6 md:p-[3px] [&_svg]:size-full"
      style={{ color, backgroundColor: `${color}1a`, borderColor: `${color}33` }}
    >
      {icon}
    </div>
  );
}

export function getSiteTabs(): LayoutTab[] {
  return getLayoutTabs(source.getPageTree(), {
    transform(option) {
      if (option.unlisted || option.url === '/docs/ccna-labs') return null;
      const color = TAB_COLORS[option.url];
      return color ? { ...option, icon: tinted(option.icon, color) } : option;
    },
  });
}
