import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getDueSources } from '../repository/dueRepository';
import { DueItem } from '../types/dueItem';
import { ScreenStatus } from '../types/screenStatus';
import { buildDueItems } from '../utils/buildDueItems';
import { useCoursesData } from './useCoursesData';
import { useMinutesSince } from './useMinutesSince';
import { useNow } from './useNow';

export type TodayData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  items: DueItem[];
  refresh: () => void;
  isRefreshing: boolean;
};

// REAL data (phase 4): assignments, quizzes, events and discussion topics from the pinned courses, with the Submitted date. Notes, ticks and
// reminders are not saved yet. Courses come from the courses hook, so a hidden or renamed course is handled in one place.
export function useTodayData(): TodayData {
  const { courses, status: coursesStatus, refresh: refreshCourses } = useCoursesData();
  const now = useNow();

  // Only pinned courses are asked about, to keep the number of requests (and the wait) small. With nothing pinned, every
  // open course is used so Today is never empty by accident. The key lists the ids, so pinning or hiding asks again.
  const openCourses = courses.filter((course) => course.canOpen && !course.isPast && !course.isHidden);
  const pinnedCourses = openCourses.filter((course) => course.isPinned);
  const todayCourses = pinnedCourses.length > 0 ? pinnedCourses : openCourses;
  const openCourseIds = todayCourses.map((course) => course.id).join(',');
  const canAsk = coursesStatus === 'ready' || coursesStatus === 'offline';
  const query = useQuery({
    queryKey: ['dueSources', openCourseIds],
    queryFn: () => getDueSources(todayCourses),
    enabled: canAsk,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const items = useMemo(
    () => (query.data ? buildDueItems(query.data.data, courses, now) : []),
    [query.data, courses, now],
  );
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (coursesStatus === 'loading' || (canAsk && query.isPending)) {
    status = 'loading';
  } else if (coursesStatus === 'error' || (query.data === undefined && query.isError)) {
    status = 'error';
  } else if (coursesStatus === 'offline' || query.data?.fromCache) {
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    items,
    refresh: () => {
      refreshCourses();
      query.refetch();
    },
    isRefreshing: query.isRefetching,
  };
}
