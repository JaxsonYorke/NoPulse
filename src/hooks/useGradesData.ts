import { useQueries } from '@tanstack/react-query';

import { parseCourseSchemes, resolveSelectedScheme, schemesKey } from '../grades/gradeScheme';
import { readSetting } from '../db/settings';
import { getCourseGrades } from '../repository/gradesRepository';
import { GradeCourse } from '../types/gradeCourse';
import { ScreenStatus } from '../types/screenStatus';
import { buildGradeCourse } from '../utils/buildGradeCourse';
import { collectPartialQueryResults } from '../utils/collectPartialQueryResults';
import { useCoursesData } from './useCoursesData';
import { useMinutesSince } from './useMinutesSince';
import { isFollowedCourse } from '../utils/courseFilters';

export type GradesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  gradeCourses: GradeCourse[];
  // True when no current, visible course can be checked.
  hasNoCourses: boolean;
  pendingCourseCount: number;
  failedCourseCount: number;
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 7, first part): each current, visible course's standing from Brightspace's grade items and the student's marks.
// Current, visible courses are asked about (like Today and the Inbox). `weightOverrides` are weights
// the person typed in for items that have none, by item id.
export function useGradesData(weightOverrides: Record<string, number> = {}): GradesData {
  const { courses, status: coursesStatus } = useCoursesData();
  const followedCourses = courses.filter(isFollowedCourse);
  const hasNoCourses = followedCourses.length === 0;
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && !hasNoCourses;

  const gradeQueries = useQueries({
    queries: followedCourses.map((course) => ({
      queryKey: ['courseGrades', course.id],
      queryFn: () => getCourseGrades(course),
      enabled: canAsk,
      staleTime: 10 * 60 * 1000,
      retry: false,
    })),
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
  const {
    loaded: loadedGradeResults,
    pendingCount: pendingCourseCount,
    failedCount: failedCourseCount,
  } = collectPartialQueryResults(gradeQueries);
  const loadedGrades = loadedGradeResults.flatMap(({ index, data }) => {
    const course = followedCourses[index];
    return course ? [{ course, index, data }] : [];
  });
  const gradeCourses = loadedGrades
    .map(({ course, index, data }) => {
      const saved = parseCourseSchemes(schemeQueries[index]?.data);
      const resolved = resolveSelectedScheme(saved, data.data.objects, data.data.values);
      return buildGradeCourse(
        course,
        data.data.objects,
        data.data.values,
        { ...resolved?.weights, ...weightOverrides },
        { excludedIds: resolved?.excludedIds, name: resolved?.name },
      );
    })
    .filter((gradeCourse): gradeCourse is GradeCourse => gradeCourse !== null);
  const fetchedAt = loadedGrades.length > 0 ? Math.min(...loadedGrades.map(({ data }) => data.fetchedAt)) : undefined;
  const fromCache = loadedGrades.some(({ data }) => data.fromCache);
  const minutesSinceUpdate = useMinutesSince(fetchedAt);

  let status: ScreenStatus = 'ready';
  if (coursesStatus === 'loading' || (gradeCourses.length === 0 && pendingCourseCount > 0)) {
    status = 'loading';
  } else if (coursesStatus === 'error' || (gradeCourses.length === 0 && failedCourseCount > 0)) {
    status = 'error';
  } else if (!hasNoCourses && (coursesStatus === 'offline' || fromCache)) {
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    gradeCourses,
    hasNoCourses,
    pendingCourseCount,
    failedCourseCount,
    refresh: () => {
      gradeQueries.forEach((gradeQuery) => void gradeQuery.refetch());
    },
    isRefreshing: gradeQueries.some((gradeQuery) => gradeQuery.isRefetching),
  };
}
