'use client';

import type { ReactNode } from 'react';
import { RootProvider } from '@fumadocs/base-ui/provider/next';

// The portfolio's ⌘K is taken by its command menu, so docs search answers to
// "/" instead (ignored while typing in a field). Lives in a client module
// because the hotkey matcher is a function.
const searchHotKey = [
  {
    key: (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return false;
      const t = e.target as HTMLElement | null;
      return !(
        t &&
        (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      );
    },
    display: '/',
  },
];

// preload: false — the search dialog (Orama client, ~96 KB gzip) loads on
// first open instead of on every page view, where it competed with the
// LCP image for bandwidth.
export function Provider({ children }: { children: ReactNode }) {
  return (
    <RootProvider
      // Fumadocs ships its own "D toggles the theme" hotkey. ThemeToggle already owns that key
      // (with the reveal animation), and two handlers started two theme switches at once: the
      // first view transition was cancelled and logged "Transition was skipped".
      theme={{ hotKey: false }}
      search={{ hotKey: searchHotKey, preload: false }}
    >
      {children}
    </RootProvider>
  );
}
