import type { ReactNode } from 'react';

// Pure-neutral design system (2026-12-30): no violet primary override on /blog.
export default function BlogLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
