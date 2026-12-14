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

// REAL data (phase 4): assignments and quizzes from every open course, with the Submitted date. Notes, ticks and
// reminders are not saved yet. Courses come from the courses hook, so a hidden or renamed course is handled in one place.
export function useTodayData(): TodayData {
  const { courses, status: coursesStatus, refresh: refreshCourses } = useCoursesData();
  const now = useNow();

  // The courses that can be asked about. The key lists their ids, so hiding a course or a new term asks again.
  const openCourseIds = courses
    .filter((course) => course.canOpen && !course.isPast && !course.isHidden)
    .map((course) => course.id)
    .join(',');
  const canAsk = coursesStatus === 'ready' || coursesStatus === 'offline';
  const query = useQuery({
    queryKey: ['dueSources', openCourseIds],
    queryFn: () => getDueSources(courses),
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
