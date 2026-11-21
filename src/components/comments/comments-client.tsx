'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

// The widget brings a rich-text editor (about 180 KB compressed). It loads only when the reader
// gets near the comments, so it never competes with the page's first paint.
const Comments = dynamic(() => import('@fuma-comment/react').then((m) => m.Comments), {
  ssr: false,
  loading: () => <p className="text-sm text-fd-muted-foreground">Loading comments…</p>,
});

const SIGNED_IN_COOKIE = 'fc_gh_signed_in';

// The cookie only changes across a full-page redirect, so there is nothing to subscribe to.
const noSubscribe = () => () => {};
const readSignedIn = () => document.cookie.split('; ').includes(`${SIGNED_IN_COOKIE}=1`);

/** Whether the reader is signed in (from the readable flag cookie; `false` during SSR). */
function useSignedIn(): boolean {
  return useSyncExternalStore(noSubscribe, readSignedIn, () => false);
}

const subscribeHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const readCommentsHash = () => window.location.hash === '#comments';

/**
 * Whether the widget should load: the section is within one screen of the viewport, or the
 * page was opened at `#comments`. Stays true once it turns true.
 *
 * @returns A ref for the section and the load flag.
 */
function useLoadWhenNear<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);
  const linked = useSyncExternalStore(subscribeHash, readCommentsHash, () => false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: '100% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);
  return [ref, near || linked];
}

/** Full-page load of a sign-in route: these are API routes that redirect to and from GitHub. */
function goToAuth(action: 'login' | 'logout') {
  const url = new URL(`/api/comments/oauth/${action}`, window.location.origin);
  url.searchParams.set('return', window.location.href);
  window.location.assign(url);
}

const label = 'font-mono text-[11px] uppercase tracking-[0.14em] text-fd-muted-foreground';
const action = `${label} transition-colors hover:text-fd-foreground`;

/**
 * Comment section: one label row (COMMENTS · GitHub ↗ · Sign out) over the widget.
 * Formatting buttons stay hidden until the editor is used (see `.rn-comments` in globals.css).
 *
 * @param page - Thread key from `toPageKey`.
 * @param discussionsUrl - Link to the Discussions category on GitHub.
 */
export function CommentsClient({ page, discussionsUrl }: { page: string; discussionsUrl: string }) {
  const signedIn = useSignedIn();
  const [ref, load] = useLoadWhenNear<HTMLDivElement>();

  return (
    <div ref={ref} className="rn-comments flex min-h-24 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="comments-heading" className={label}>
          Comments
        </h2>
        <div className="flex items-baseline gap-4">
          <a href={discussionsUrl} target="_blank" rel="noreferrer noopener" className={action}>
            GitHub ↗
          </a>
          {signedIn ? (
            <button type="button" onClick={() => goToAuth('logout')} className={action}>
              Sign out
            </button>
          ) : null}
        </div>
      </div>
      {load ? (
        <Comments
          page={page}
          apiUrl="/api/comments"
          mention={{ enabled: true }}
          auth={{ type: 'api', signIn: () => goToAuth('login') }}
          editor={{ placeholder: 'Leave a comment…' }}
          className="w-full"
        />
      ) : null}
    </div>
  );
}
