import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getDueSources, readSavedDueSources } from '../repository/dueRepository';
import { DueItem } from '../types/dueItem';
import { ScreenStatus } from '../types/screenStatus';
import { buildDueItems, overdueWindowDays, PastOptions, pastWindowDays } from '../utils/buildDueItems';
import { useCoursesData } from './useCoursesData';
import { useMinutesSince } from './useMinutesSince';
import { useNow } from './useNow';

export type TodayData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  items: DueItem[];
  // True when no course is pinned, so nothing was asked about. The screen tells the person to pin some.
  hasNoPinnedCourses: boolean;
  // True while fresh answers are on their way and the saved list is shown meanwhile.
  isUpdating: boolean;
  refresh: () => void;
  isRefreshing: boolean;
};

// REAL data (phase 4): assignments, quizzes, events and discussion topics from the pinned courses, with the Submitted
// date. Only pinned courses are asked about, to keep the number of requests (and the wait) small. The last list is saved,
// so it shows at once while the fresh answers load. Courses come from the courses hook, so a hidden or renamed course is
// handled in one place.
// `past` (the Past switch is on) adds finished work from the last 90 days, which asks for more.
export function useTodayData(past?: PastOptions): TodayData {
  const { courses, status: coursesStatus, refresh: refreshCourses } = useCoursesData();
  const now = useNow();

  const pinnedCourses = courses.filter(
    (course) => course.canOpen && !course.isPast && !course.isHidden && course.isPinned,
  );
  const hasNoPinnedCourses = pinnedCourses.length === 0;
  // The key lists the ids, so pinning or hiding a course asks again.
  const pinnedIds = pinnedCourses.map((course) => course.id);
  const pinnedKey = pinnedIds.join(',');
  const lookBackDays = past ? pastWindowDays : overdueWindowDays;
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && !hasNoPinnedCourses;

  const saved = useQuery({
    queryKey: ['dueSaved', pinnedKey, lookBackDays],
    queryFn: () => readSavedDueSources(pinnedIds, lookBackDays),
    enabled: !hasNoPinnedCourses,
    staleTime: Infinity,
  });
  const query = useQuery({
    queryKey: ['dueSources', pinnedKey, lookBackDays],
    queryFn: () => getDueSources(pinnedCourses, Date.now(), lookBackDays),
    enabled: canAsk,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  // Fresh answers once they arrive, the saved list until then.
  const shown = query.data ?? saved.data ?? undefined;
  const items = useMemo(
    () => (shown ? buildDueItems(shown.data, courses, now, past) : []),
    [shown, courses, now, past],
  );
  const minutesSinceUpdate = useMinutesSince(shown?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (hasNoPinnedCourses && coursesStatus !== 'loading') {
    status = 'ready';
  } else if (coursesStatus === 'loading' || (shown === undefined && (saved.isPending || query.isPending))) {
    status = 'loading';
  } else if (coursesStatus === 'error' || (shown === undefined && query.isError)) {
    status = 'error';
  } else if (coursesStatus === 'offline' || query.data?.fromCache || (query.isError && shown !== undefined)) {
    // Only an answer from a real request counts: the saved copy shown while the first request is still running is also
    // marked as a copy, but that is not "offline", so the pill waits until a call has actually failed.
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    items,
    hasNoPinnedCourses,
    isUpdating: query.isFetching && !query.isRefetching,
    refresh: () => {
      refreshCourses();
      query.refetch();
    },
    isRefreshing: query.isRefetching,
  };
}
