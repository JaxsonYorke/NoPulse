import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getCourseGrades } from '../repository/gradesRepository';
import { GradeCourse } from '../types/gradeCourse';
import { ScreenStatus } from '../types/screenStatus';
import { buildGradeCourse } from '../utils/buildGradeCourse';
import { useCoursesData } from './useCoursesData';
import { useMinutesSince } from './useMinutesSince';

export type GradesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  gradeCourses: GradeCourse[];
  // True when no course is pinned, so nothing was asked about. The screen tells the person to pin some.
  hasNoPinnedCourses: boolean;
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 7, first part): the standing of each pinned course from Brightspace's grade items and the student's marks.
// Only pinned courses are asked about (like Today and the Inbox), to keep the requests few. `weightOverrides` are weights
// the person typed in for items that have none, by item id.
export function useGradesData(weightOverrides: Record<string, number> = {}): GradesData {
  const { courses, status: coursesStatus } = useCoursesData();
  const pinnedCourses = courses.filter(
    (course) => course.canOpen && !course.isPast && !course.isHidden && course.isPinned,
  );
  const hasNoPinnedCourses = pinnedCourses.length === 0;
  const pinnedKey = pinnedCourses.map((course) => course.id).join(',');
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && !hasNoPinnedCourses;

  const query = useQuery({
    queryKey: ['courseGradesAll', pinnedKey],
    queryFn: async () => {
      const results = await Promise.all(pinnedCourses.map((course) => getCourseGrades(course)));
      return {
        perCourse: results.map((result, index) => ({ course: pinnedCourses[index], ...result.data })),
        fetchedAt: Math.min(...results.map((result) => result.fetchedAt)),
        fromCache: results.some((result) => result.fromCache),
      };
    },
    enabled: canAsk,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const gradeCourses = useMemo(
    () =>
      (query.data?.perCourse ?? [])
        .map((entry) => buildGradeCourse(entry.course, entry.objects, entry.values, weightOverrides))
        .filter((gradeCourse): gradeCourse is GradeCourse => gradeCourse !== null),
    [query.data, weightOverrides],
  );
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (hasNoPinnedCourses && coursesStatus !== 'loading') {
    status = 'ready';
  } else if (coursesStatus === 'loading' || query.isPending) {
    status = 'loading';
  } else if (coursesStatus === 'error' || query.isError) {
    status = 'error';
  } else if (coursesStatus === 'offline' || query.data?.fromCache) {
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    gradeCourses,
    hasNoPinnedCourses,
    refresh: () => void query.refetch(),
    isRefreshing: query.isRefetching,
  };
}
