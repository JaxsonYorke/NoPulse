import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getAnnouncementSources } from '../repository/announcementRepository';
import { Announcement } from '../types/announcement';
import { ScreenStatus } from '../types/screenStatus';
import { buildAnnouncements } from '../utils/buildAnnouncements';
import { useCoursesData } from './useCoursesData';
import { useItemState } from './useItemState';
import { useMinutesSince } from './useMinutesSince';
import { useNow } from './useNow';

export type InboxData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  announcements: Announcement[];
  // True when no course is pinned, so nothing was asked about. The screen tells the person to pin some.
  hasNoPinnedCourses: boolean;
  refresh: () => void;
  // True while a pull-to-refresh is running.
  isRefreshing: boolean;
};

// REAL data (phase 5): announcements from the pinned courses. Read marks are kept on the phone (item_state), because
// Brightspace has no read flag for announcements (test T7).
// With a course id, only that course's announcements (the course page's News tab), pinned or not.
export function useInboxData(courseId?: string): InboxData {
  const { courses, status: coursesStatus } = useCoursesData();
  const { stateById } = useItemState();
  const now = useNow();

  const pinnedCourses = courses.filter((course) =>
    courseId
      ? course.id === courseId && course.canOpen
      : course.canOpen && !course.isPast && !course.isHidden && course.isPinned,
  );
  const hasNoPinnedCourses = !courseId && pinnedCourses.length === 0;
  // The key lists the ids, so pinning or hiding a course asks again.
  const pinnedKey = pinnedCourses.map((course) => course.id).join(',');
  const canAsk = (coursesStatus === 'ready' || coursesStatus === 'offline') && pinnedCourses.length > 0;

  const query = useQuery({
    queryKey: ['announcements', pinnedKey],
    queryFn: () => getAnnouncementSources(pinnedCourses),
    enabled: canAsk,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const readMarks = useMemo(() => {
    const marks: Record<string, number | undefined> = {};
    for (const [id, state] of Object.entries(stateById)) marks[id] = state.doneAt;
    return marks;
  }, [stateById]);
  const announcements = useMemo(
    () => (query.data ? buildAnnouncements(query.data.data, pinnedCourses, readMarks, now) : []),
    // pinnedCourses is a new array each render; its ids are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query.data, pinnedKey, readMarks, now],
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
    announcements,
    hasNoPinnedCourses,
    refresh: () => void query.refetch(),
    isRefreshing: query.isRefetching,
  };
}
