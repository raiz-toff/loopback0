'use client';

import type { ReactNode } from 'react';
import { RootProvider } from '@fumadocs/base-ui/provider/next';

// CommandMenu (mounted in DsNavbar) is the single unified search & command
// palette across the entire site: it queries Fumadocs /api/search directly and
// also intercepts sidebar search clicks via useSearchContext(), so Fumadocs's
// separate search dialog never needs to mount.
// Fumadocs SearchProvider runs `hotKey.every(...)` on every keydown, so passing
// an empty `[]` triggers vacuous truth (`[].every() === true`) and calls
// `e.preventDefault()` on every keystroke! Returning `false` disables its
// internal hotkey listener cleanly while keeping the "/" badge in the sidebar.
const disabledFumadocsHotKey = [
  {
    key: () => false,
    display: '/',
  },
];

function NullSearchDialog() {
  return null;
}

export function Provider({ children }: { children: ReactNode }) {
  return (
    <RootProvider
      // Fumadocs ships its own "D toggles the theme" hotkey. ThemeToggle already owns that key
      // (with the reveal animation), and two handlers started two theme switches at once: the
      // first view transition was cancelled and logged "Transition was skipped".
      theme={{ hotKey: false }}
      search={{
        hotKey: disabledFumadocsHotKey,
        preload: false,
        SearchDialog: NullSearchDialog,
      }}
    >
      {children}
    </RootProvider>
  );
}
