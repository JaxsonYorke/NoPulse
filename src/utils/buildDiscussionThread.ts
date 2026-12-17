import { DiscussionPost } from '../types/discussion';

// Puts a topic's posts in reading order: each thread's first post, then its replies under it, oldest first at every level.
// A post whose parent is missing (not returned, or hidden) is shown as a first post rather than lost.
export function buildDiscussionThread(posts: Omit<DiscussionPost, 'depth'>[]): DiscussionPost[] {
  const ids = new Set(posts.map((post) => post.id));
  const childrenOf = new Map<string, Omit<DiscussionPost, 'depth'>[]>();
  const roots: Omit<DiscussionPost, 'depth'>[] = [];
  for (const post of posts) {
    if (post.parentId !== undefined && ids.has(post.parentId)) {
      childrenOf.set(post.parentId, [...(childrenOf.get(post.parentId) ?? []), post]);
    } else {
      roots.push(post);
    }
  }
  const byTime = (a: Omit<DiscussionPost, 'depth'>, b: Omit<DiscussionPost, 'depth'>) =>
    (a.postedAt ?? 0) - (b.postedAt ?? 0);
  const ordered: DiscussionPost[] = [];
  function visit(post: Omit<DiscussionPost, 'depth'>, depth: number) {
    ordered.push({ ...post, depth });
    for (const child of (childrenOf.get(post.id) ?? []).sort(byTime)) visit(child, depth + 1);
  }
  for (const root of roots.sort(byTime)) visit(root, 0);
  return ordered;
}
