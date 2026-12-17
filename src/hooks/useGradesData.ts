import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { parseCourseSchemes, resolveSelectedScheme, schemesKey } from '../grades/gradeScheme';
import { readSetting } from '../db/settings';
import { getCourseGrades } from '../repository/gradesRepository';
import { GradeCourse } from '../types/gradeCourse';
import { ScreenStatus } from '../types/screenStatus';
import { buildGradeCourse } from '../utils/buildGradeCourse';
import { useCoursesData } from './useCoursesData';
import { useMinutesSince } from './useMinutesSince';
import { isFollowedCourse } from '../utils/courseFilters';

export type GradesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  gradeCourses: GradeCourse[];
  // True when no course is pinned, so nothing was asked about. The screen tells the person to pin some.
  hasNoCourses: boolean;
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 7, first part): the standing of each pinned course from Brightspace's grade items and the student's marks.
// Only pinned courses are asked about (like Today and the Inbox), to keep the requests few. `weightOverrides` are weights
// the person typed in for items that have none, by item id.
export function useGradesData(weightOverrides: Record<string, number> = {}): GradesData {
  const { courses, status: coursesStatus } = useCoursesData();
  const followedCourses = courses.filter(isFollowedCourse);
  const hasNoCourses = followedCourses.length === 0;
  const followedKey = followedCourses.map((course) => course.id).join(',');
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && !hasNoCourses;

  const query = useQuery({
    queryKey: ['courseGradesAll', followedKey],
    queryFn: async () => {
      const results = await Promise.all(followedCourses.map((course) => getCourseGrades(course)));
      return {
        perCourse: results.map((result, index) => ({ course: followedCourses[index], ...result.data })),
        fetchedAt: Math.min(...results.map((result) => result.fetchedAt)),
        fromCache: results.some((result) => result.fromCache),
      };
    },
    enabled: canAsk,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  // Each course's saved grading schemes (the course page's scheme tabs pick which one counts). Same cache key as useCourseSchemes.
  const schemeQueries = useQueries({
    queries: followedCourses.map((course) => ({
      queryKey: ['setting', schemesKey(course.id)],
      queryFn: async () => (await readSetting(schemesKey(course.id))) ?? '',
      staleTime: Infinity,
      retry: 5,
      retryDelay: 500,
    })),
  });
  const schemeTexts = schemeQueries.map((schemeQuery) => schemeQuery.data ?? '').join('\u0000');
  const gradeCourses = useMemo(
    () =>
      (query.data?.perCourse ?? [])
        .map((entry) => {
          const index = followedCourses.findIndex((course) => course.id === entry.course.id);
          const saved = parseCourseSchemes(index >= 0 ? schemeQueries[index]?.data : null);
          const resolved = resolveSelectedScheme(saved, entry.objects, entry.values);
          return buildGradeCourse(
            entry.course,
            entry.objects,
            entry.values,
            { ...resolved?.weights, ...weightOverrides },
            { excludedIds: resolved?.excludedIds, name: resolved?.name },
          );
        })
        .filter((gradeCourse): gradeCourse is GradeCourse => gradeCourse !== null),
    // The scheme queries are a new array each render; their saved texts are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query.data, weightOverrides, schemeTexts],
  );
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  let status: ScreenStatus = 'ready';
  if (hasNoCourses && coursesStatus !== 'loading') {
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
    hasNoCourses,
    refresh: () => void query.refetch(),
    isRefreshing: query.isRefetching,
  };
}
