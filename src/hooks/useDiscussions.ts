import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getForums, getForumTopics, getTopicPosts } from '../repository/discussionRepository';
import { DiscussionTopic, DiscussionTopicStats } from '../types/discussion';
import { ScreenStatus } from '../types/screenStatus';
import { buildDiscussionTopicStats } from '../utils/buildDiscussionTopicStats';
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

export type CourseDiscussionTopic = {
  topic: DiscussionTopic;
  forumName: string;
  // Null while the topic's posts have not arrived yet.
  stats: DiscussionTopicStats | null;
};

// Every topic of a course with its post counts, for the Discussions tab (design: one list). That is one request for the forums,
// one per forum for its topics and one per topic for its posts, so they all go through the request queue and the saved copies
// are reused (the posts call is the same one the topic page makes).
export function useCourseDiscussionTopics(courseId: string) {
  const forumsData = useForums(courseId);
  const topicQueries = useQueries({
    queries: forumsData.forums.map((forum) => ({
      queryKey: ['forumTopics', courseId, forum.id],
      queryFn: () => getForumTopics(courseId, forum.id),
      staleTime: 10 * 60 * 1000,
      retry: false,
    })),
  });
  const topics = topicQueries.flatMap((query, index) =>
    (query.data?.data ?? []).map((topic) => ({ topic, forumName: forumsData.forums[index].name })),
  );
  const postQueries = useQueries({
    queries: topics.map(({ topic }) => ({
      queryKey: ['topicPosts', courseId, topic.forumId, topic.id],
      queryFn: () => getTopicPosts(courseId, topic.forumId, topic.id),
      staleTime: 5 * 60 * 1000,
      retry: false,
    })),
  });
  const items: CourseDiscussionTopic[] = topics.map((entry, index) => ({
    ...entry,
    stats: postQueries[index].data ? buildDiscussionTopicStats(postQueries[index].data.data) : null,
  }));
  const isLoadingTopics = topicQueries.some((query) => query.isPending);
  return {
    ...forumsData,
    status: forumsData.status === 'ready' && isLoadingTopics ? ('loading' as const) : forumsData.status,
    items,
    refresh: () => {
      forumsData.refresh();
      topicQueries.forEach((query) => void query.refetch());
      postQueries.forEach((query) => void query.refetch());
    },
  };
}
