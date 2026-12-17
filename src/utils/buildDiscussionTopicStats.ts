import { DiscussionPost, DiscussionTopicStats } from '../types/discussion';

export function buildDiscussionTopicStats(posts: Omit<DiscussionPost, 'depth'>[]): DiscussionTopicStats {
  const ids = new Set(posts.map((post) => post.id));
  const times = posts.map((post) => post.postedAt).filter((time): time is number => time !== undefined);
  return {
    // A post whose parent is missing counts as a thread start, as in the thread view.
    threads: posts.filter((post) => post.parentId === undefined || !ids.has(post.parentId)).length,
    posts: posts.length,
    unread: posts.filter((post) => !post.isRead).length,
    lastPostAt: times.length > 0 ? Math.max(...times) : undefined,
  };
}
