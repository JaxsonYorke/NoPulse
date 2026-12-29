import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getDueSources, readSavedDueSources } from '../repository/dueRepository';
import { DueItem } from '../types/dueItem';
import { ScreenStatus } from '../types/screenStatus';
import { buildDueItems, overdueWindowDays, PastOptions, pastWindowDays } from '../utils/buildDueItems';
import { collectPartialQueryResults } from '../utils/collectPartialQueryResults';
import { useCoursesData } from './useCoursesData';
import { useMinutesSince } from './useMinutesSince';
import { useNow } from './useNow';
import { isFollowedCourse } from '../utils/courseFilters';

export type TodayData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  items: DueItem[];
  // True when no current, visible course can be checked.
  hasNoCourses: boolean;
  // True while fresh answers are on their way and saved or completed course results are shown.
  isUpdating: boolean;
  pendingCourseCount: number;
  failedCourseCount: number;
  refresh: () => void;
  isRefreshing: boolean;
};

// REAL data (phase 4): assignments, quizzes, events and discussion topics from current, visible courses, with the
// Submitted date. Each course is queried separately, so its result can show while the others load. Results are saved per
// course and reused while fresh answers load. Courses come from the courses hook, so hidden or renamed courses are
// handled in one place.
// `past` (the Past switch is on) adds finished work from the last 90 days, which asks for more.
export function useTodayData(past?: PastOptions): TodayData {
  const { courses, status: coursesStatus, refresh: refreshCourses } = useCoursesData();
  const now = useNow();

  const followedCourses = courses.filter(isFollowedCourse);
  const hasNoCourses = followedCourses.length === 0;
  // The key lists the ids, so pinning or hiding a course asks again.
  const followedIds = followedCourses.map((course) => course.id);
  const followedKey = followedIds.join(',');
  const lookBackDays = past ? pastWindowDays : overdueWindowDays;
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && !hasNoCourses;

  const saved = useQuery({
    queryKey: ['dueSaved', followedKey, lookBackDays],
    queryFn: () => readSavedDueSources(followedIds, lookBackDays),
    enabled: !hasNoCourses,
    staleTime: Infinity,
  });
  const savedCourseQueries = useQueries({
    queries: followedCourses.map((course) => ({
      queryKey: ['dueSaved', course.id, lookBackDays],
      queryFn: () => readSavedDueSources([course.id], lookBackDays),
      enabled: !hasNoCourses,
      staleTime: Infinity,
    })),
  });
  const dueQueries = useQueries({
    queries: followedCourses.map((course) => ({
      queryKey: ['dueSources', course.id, lookBackDays],
      queryFn: () => getDueSources([course], Date.now(), lookBackDays),
      enabled: canAsk,
      staleTime: 10 * 60 * 1000,
      retry: false,
    })),
  });

  const courseResults = collectPartialQueryResults(
    followedCourses.map((course, index) => {
      const query = dueQueries[index];
      const savedCourse = savedCourseQueries[index]?.data;
      const legacySaved = saved.data
        ? { ...saved.data, data: saved.data.data.filter((source) => source.courseId === course.id) }
        : undefined;
      const data = query?.data ?? savedCourse ?? legacySaved;
      return {
        data: data ?? undefined,
        isPending: !!query?.isPending && data === undefined,
        isError: !!query?.isError && data === undefined,
      };
    }),
  );
  const shownResults = courseResults.loaded.map(({ data }) => data);
  const sources = shownResults.flatMap((result) => result.data);
  const items = useMemo(
    () => (shownResults.length > 0 ? buildDueItems(sources, courses, now, past) : []),
    [shownResults.length, sources, courses, now, past],
  );
  const fetchedAt =
    shownResults.length > 0 ? Math.min(...shownResults.map((result) => result.fetchedAt)) : undefined;
  const fromCache = dueQueries.some((query) => query.data?.fromCache);
  const minutesSinceUpdate = useMinutesSince(fetchedAt);

  let status: ScreenStatus = 'ready';
  if (hasNoCourses && coursesStatus !== 'loading') {
    status = 'ready';
  } else if (
    coursesStatus === 'loading' ||
    (shownResults.length === 0 &&
      (saved.isPending || savedCourseQueries.some((query) => query.isPending) || courseResults.pendingCount > 0))
  ) {
    status = 'loading';
  } else if (coursesStatus === 'error' || (shownResults.length === 0 && courseResults.failedCount > 0)) {
    status = 'error';
  } else if (
    coursesStatus === 'offline' ||
    fromCache ||
    (shownResults.length > 0 && dueQueries.some((query) => query.isError))
  ) {
    // Only an answer from a real request counts: the saved copy shown while the first request is still running is also
    // marked as a copy, but that is not "offline", so the pill waits until a call has actually failed.
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    items,
    hasNoCourses,
    isUpdating:
      shownResults.length > 0 && dueQueries.some((query) => query.isFetching && !query.isRefetching),
    pendingCourseCount: courseResults.pendingCount,
    failedCourseCount: courseResults.failedCount,
    refresh: () => {
      refreshCourses();
      dueQueries.forEach((query) => void query.refetch());
    },
    isRefreshing: dueQueries.some((query) => query.isRefetching),
  };
}
