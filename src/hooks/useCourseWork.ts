import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getCourseWork } from '../repository/workRepository';
import { Course } from '../types/course';
import { ScreenStatus } from '../types/screenStatus';
import { buildWorkItems, WorkItem } from '../utils/buildWorkItems';
import { useItemState } from './useItemState';
import { useMinutesSince } from './useMinutesSince';
import { useNow } from './useNow';

export type CourseWorkData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  items: WorkItem[];
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 5): the assignments and quizzes of one course. The phone's Done ticks (made on Today) count as finished.
export function useCourseWork(course: Course): CourseWorkData {
  const { stateById } = useItemState();
  const now = useNow();
  const query = useQuery({
    queryKey: ['courseWork', course.id],
    queryFn: () => getCourseWork(course),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const doneAtById = useMemo(() => {
    const marks: Record<string, number | undefined> = {};
    for (const [id, state] of Object.entries(stateById)) marks[id] = state.doneAt;
    return marks;
  }, [stateById]);
  const items = useMemo(
    () => (query.data ? buildWorkItems(query.data.data, doneAtById, now) : []),
    [query.data, doneAtById, now],
  );
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (query.isPending) status = 'loading';
  else if (query.isError) status = 'error';
  else if (query.data?.fromCache) status = 'offline';

  return { status, minutesSinceUpdate, items, refresh: () => void query.refetch(), isRefreshing: query.isRefetching };
}
