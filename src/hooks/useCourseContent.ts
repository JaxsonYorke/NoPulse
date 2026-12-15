import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getCourseContent } from '../repository/contentRepository';
import { Course } from '../types/course';
import { ContentModule } from '../types/courseContent';
import { ScreenStatus } from '../types/screenStatus';
import { buildContentTree } from '../utils/buildContentTree';
import { useMinutesSince } from './useMinutesSince';

export type CourseContentData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  modules: ContentModule[];
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data: the table of contents of one course.
export function useCourseContent(course: Course): CourseContentData {
  const query = useQuery({
    queryKey: ['courseContent', course.id],
    queryFn: () => getCourseContent(course),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const modules = useMemo(() => (query.data ? buildContentTree(query.data.data) : []), [query.data]);
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (query.isPending) status = 'loading';
  else if (query.isError) status = 'error';
  else if (query.data?.fromCache) status = 'offline';

  return { status, minutesSinceUpdate, modules, refresh: () => void query.refetch(), isRefreshing: query.isRefetching };
}
