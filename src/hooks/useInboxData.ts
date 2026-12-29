import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getAnnouncementSources } from '../repository/announcementRepository';
import { Announcement } from '../types/announcement';
import { ScreenStatus } from '../types/screenStatus';
import { buildAnnouncements } from '../utils/buildAnnouncements';
import { useCoursesData } from './useCoursesData';
import { useItemState } from './useItemState';
import { useMinutesSince } from './useMinutesSince';
import { useNow } from './useNow';
import { isFollowedCourse } from '../utils/courseFilters';
import { collectPartialQueryResults } from '../utils/collectPartialQueryResults';

export type InboxData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  announcements: Announcement[];
  // True when no current, visible course can be checked.
  hasNoCourses: boolean;
  pendingCourseCount: number;
  failedCourseCount: number;
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 5): announcements from current, visible courses. Read marks are kept on the phone (item_state), because
// Brightspace has no read flag for announcements (test T7).
// With a course id, only that course's announcements (the course page's News tab), pinned or not.
export function useInboxData(courseId?: string): InboxData {
  const { courses, status: coursesStatus } = useCoursesData();
  const { stateById } = useItemState();
  const now = useNow();

  const followedCourses = courses.filter((course) =>
    courseId ? course.id === courseId && course.canOpen : isFollowedCourse(course),
  );
  const hasNoCourses = !courseId && followedCourses.length === 0;
  // The key lists the ids, so pinning or hiding a course asks again.
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && followedCourses.length > 0;

  const announcementQueries = useQueries({
    queries: followedCourses.map((course) => ({
      queryKey: ['announcements', course.id],
      queryFn: () => getAnnouncementSources([course]),
      enabled: canAsk,
      staleTime: 10 * 60 * 1000,
      retry: false,
    })),
  });

  const readMarks = useMemo(() => {
    const marks: Record<string, number | undefined> = {};
    for (const [id, state] of Object.entries(stateById)) marks[id] = state.doneAt;
    return marks;
  }, [stateById]);
  const {
    loaded: loadedAnnouncementResults,
    pendingCount: pendingCourseCount,
    failedCount: failedCourseCount,
  } = collectPartialQueryResults(announcementQueries);
  const loadedResults = loadedAnnouncementResults.map(({ data }) => data);
  const announcements = buildAnnouncements(
    loadedResults.flatMap((result) => result.data),
    followedCourses,
    readMarks,
    now,
  );
  const fetchedAt = loadedResults.length > 0 ? Math.min(...loadedResults.map((result) => result.fetchedAt)) : undefined;
  const fromCache = loadedResults.some((result) => result.fromCache);
  const minutesSinceUpdate = useMinutesSince(fetchedAt);

  let status: ScreenStatus = 'ready';
  if (hasNoCourses && coursesStatus !== 'loading') {
    status = 'ready';
  } else if (coursesStatus === 'loading' || (loadedResults.length === 0 && pendingCourseCount > 0)) {
    status = 'loading';
  } else if (coursesStatus === 'error' || (loadedResults.length === 0 && failedCourseCount > 0)) {
    status = 'error';
  } else if (coursesStatus === 'offline' || fromCache) {
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    announcements,
    hasNoCourses,
    pendingCourseCount,
    failedCourseCount,
    refresh: () => {
      announcementQueries.forEach((query) => void query.refetch());
    },
    isRefreshing: announcementQueries.some((query) => query.isRefetching),
  };
}
