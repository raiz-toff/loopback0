'use client';

import { usePathname } from 'next/navigation';

// Re-tints the whole site's accent (`--color-fd-primary`) based on the active
// section. On Labs it also hides the global aurora/grain backdrop, because the
// Labs section has its own random themed backdrop (see labs-background.tsx) —
// so only one background shows at a time. Injected as a <style> so it is
// server-rendered (no flash) and updates live on navigation.
const SECTION_THEME: Record<
  string,
  { light: string; dark: string; hideBase?: boolean }
> = {
  // Labs has its own circuit-traces backdrop, so hide the global aurora/grain
  // there — only one background shows.
  labs: { light: '#b45309', dark: '#fbbf24', hideBase: true }, // amber / gold
  projects: { light: '#2563eb', dark: '#60a5fa' }, // blue
  // (blog is a standalone /blog route — its violet accent lives in
  // src/app/(home)/blog/layout.tsx)
};

// The section's own colour, the one its badge has in the sidebar switcher (lib/site-tabs.tsx).
// It is exposed as `--section-color`; the docs sidebar washes its top with it (globals.css,
// "Section colour on the docs sidebar"). The design system keeps links and buttons in Night, so
// this colour is a signal for "which section am I in", never an accent for controls.
const SECTION_COLOR: Record<string, { light: string; dark: string }> = {
  labs: { light: '#b45309', dark: '#fbbf24' }, // amber / gold
  projects: { light: '#2563eb', dark: '#60a5fa' }, // blue
  'ccna-labs': { light: '#0e7490', dark: '#22d3ee' }, // cyan
};

export function SectionTheme() {
  const pathname = usePathname();
  const section = pathname.split('/')[2] ?? '';
  const theme = SECTION_THEME[section];
  const color = SECTION_COLOR[section];
  if (!theme && !color) return null;

  const css =
    (theme
      ? `:root{--color-fd-primary:${theme.light};--color-fd-ring:${theme.light}}` +
        `:root.dark{--color-fd-primary:${theme.dark};--color-fd-ring:${theme.dark}}` +
        (theme.hideBase ? 'body::before,body::after{display:none}' : '')
      : '') +
    (color ? `:root{--section-color:${color.light}}:root.dark{--section-color:${color.dark}}` : '');

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
