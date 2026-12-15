import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getCourseGrades } from '../repository/gradesRepository';
import { getAssignmentsByGradeItem } from '../repository/workRepository';
import { buildGradeCourse } from '../utils/buildGradeCourse';
import { GradeCourse } from '../types/gradeCourse';
import { Course } from '../types/course';
import { ScreenStatus } from '../types/screenStatus';
import { buildCourseGrades, CourseGradeRow } from '../utils/buildCourseGrades';
import { useMinutesSince } from './useMinutesSince';

export type CourseGradesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  rows: CourseGradeRow[];
  // Where the student stands so far, or null when nothing has a mark.
  standing: GradeCourse | null;
  // The assignment each grade item belongs to (by grade item id), so a grade can open it.
  assignments: Record<string, { folderId: string; title: string }>;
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
  const standing = useMemo(
    () => (query.data ? buildGradeCourse(course, query.data.data.objects, query.data.data.values) : null),
    [course, query.data],
  );
  const assignmentsQuery = useQuery({
    queryKey: ['gradeItemAssignments', course.id],
    queryFn: () => getAssignmentsByGradeItem(course.id),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (query.isPending) status = 'loading';
  else if (query.isError) status = 'error';
  else if (query.data?.fromCache) status = 'offline';

  return {
    status,
    minutesSinceUpdate,
    rows,
    standing,
    assignments: assignmentsQuery.data ?? {},
    refresh: () => void query.refetch(),
    isRefreshing: query.isRefetching,
  };
}
