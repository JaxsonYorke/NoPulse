import { useCourses } from './useCourses';
import { Course } from '../types/course';
import { ScreenStatus } from '../types/screenStatus';

export type CoursesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  courses: Course[];
  refresh: () => void;
  isRefreshing: boolean;
};

// REAL data (slice 1), through the course repository. This hook only turns the query state into the screen's status.
export function useCoursesData(): CoursesData {
  const query = useCourses();

  let status: ScreenStatus = 'ready';
  if (query.isPending) {
    status = 'loading';
  } else if (query.data === undefined) {
    status = 'error';
  } else if (query.data.fromCache) {
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate: query.data ? Math.max(0, Math.round((Date.now() - query.data.fetchedAt) / 60000)) : 0,
    courses: query.data?.data ?? [],
    refresh: () => {
      query.refetch();
    },
    isRefreshing: query.isRefetching,
  };
}
