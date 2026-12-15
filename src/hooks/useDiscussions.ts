import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getForums, getForumTopics, getTopicPosts } from '../repository/discussionRepository';
import { ScreenStatus } from '../types/screenStatus';
import { buildDiscussionThread } from '../utils/buildDiscussionThread';
import { useMinutesSince } from './useMinutesSince';

function statusOf(query: { isPending: boolean; isError: boolean; data?: { fromCache: boolean } }): ScreenStatus {
  if (query.isPending) return 'loading';
  if (query.isError) return 'error';
  return query.data?.fromCache ? 'offline' : 'ready';
}

// REAL data, read only: the forums of a course.
export function useForums(courseId: string) {
  const query = useQuery({
    queryKey: ['forums', courseId],
    queryFn: () => getForums(courseId),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  return {
    status: statusOf(query),
    minutesSinceUpdate: useMinutesSince(query.data?.fetchedAt),
    forums: query.data?.data ?? [],
    refresh: () => void query.refetch(),
    isRefreshing: query.isRefetching,
  };
}

// The topics of one forum, asked for only once the forum is opened (`enabled`) to keep the requests few.
export function useForumTopics(courseId: string, forumId: string, enabled: boolean) {
  const query = useQuery({
    queryKey: ['forumTopics', courseId, forumId],
    queryFn: () => getForumTopics(courseId, forumId),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  return { status: statusOf(query), topics: query.data?.data ?? [] };
}

export function useTopicPosts(courseId: string, forumId: string, topicId: string) {
  const query = useQuery({
    queryKey: ['topicPosts', courseId, forumId, topicId],
    queryFn: () => getTopicPosts(courseId, forumId, topicId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const posts = useMemo(() => buildDiscussionThread(query.data?.data ?? []), [query.data]);
  return {
    status: statusOf(query),
    minutesSinceUpdate: useMinutesSince(query.data?.fetchedAt),
    posts,
    refresh: () => void query.refetch(),
    isRefreshing: query.isRefetching,
  };
}
