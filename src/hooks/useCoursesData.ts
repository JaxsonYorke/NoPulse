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

// REAL data (slice 1). Only the name and code come from Brightspace so far. Term, pins, due counts and the
// next due item stay empty until the slices that fetch them, so those parts of a card are simply not shown.
export function useCoursesData(): CoursesData {
  const query = useCourses();

  const courses: Course[] = (query.data?.data ?? []).map((enrolled) => ({
    id: String(enrolled.id),
    name: enrolled.name,
    // Dal's real code format has not been seen yet, so the code is shown as Brightspace gives it.
    prefix: enrolled.code,
    code: enrolled.code,
    hue: (enrolled.id * 47) % 360,
    term: '',
    isPinned: false,
    dueCount: 0,
    unreadCount: 0,
    nextDue: '',
    isPast: false,
  }));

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
    courses,
    refresh: () => {
      query.refetch();
    },
    isRefreshing: query.isRefetching,
  };
}
