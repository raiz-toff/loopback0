import { NextComment } from '@fuma-comment/server/next';
import { github } from '@/lib/comments/config';

// role "database" lets ownerLogins delete any comment.
const comments = NextComment({
  role: 'database',
  mention: { enabled: true },
  ...github,
});

export const { POST, PATCH, DELETE } = comments;

/**
 * Comments GET, with one change: `/api/comments/<page>/auth` answers a
 * signed-out visitor with `200 null` instead of `401`. The comment widget
 * reads both as "not signed in", but the 401 printed a red error in every
 * reader's browser console on every page with comments.
 *
 * @param args - The route handler arguments, passed through unchanged.
 * @returns The comments response; `null` with no caching for a signed-out `/auth`.
 */
export async function GET(...args: Parameters<typeof comments.GET>) {
  const response = await comments.GET(...args);
  if (response.status === 401 && new URL(args[0].url).pathname.endsWith('/auth')) {
    return Response.json(null, { headers: { 'Cache-Control': 'private, no-store' } });
  }
  return response;
}
