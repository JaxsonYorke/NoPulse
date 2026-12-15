import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getCourseGrades } from '../repository/gradesRepository';
import { Course } from '../types/course';
import { ScreenStatus } from '../types/screenStatus';
import { buildCourseGrades, CourseGradeRow } from '../utils/buildCourseGrades';
import { useMinutesSince } from './useMinutesSince';

export type CourseGradesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  rows: CourseGradeRow[];
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 5): the grade items of one course with the student's values. The standing and "what do I need" come in phase 7.
export function useCourseGrades(course: Course): CourseGradesData {
  const query = useQuery({
    queryKey: ['courseGrades', course.id],
    queryFn: () => getCourseGrades(course),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const rows = useMemo(
    () => (query.data ? buildCourseGrades(query.data.data.objects, query.data.data.values) : []),
    [query.data],
  );
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (query.isPending) status = 'loading';
  else if (query.isError) status = 'error';
  else if (query.data?.fromCache) status = 'offline';

  return { status, minutesSinceUpdate, rows, refresh: () => void query.refetch(), isRefreshing: query.isRefetching };
}
