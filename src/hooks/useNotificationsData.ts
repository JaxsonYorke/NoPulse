import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { LoggedNotification, markAllLoggedRead, readLoggedNotifications, setLoggedRead } from '../db/notificationLog';
import { CourseSummary } from '../types/course';
import { NotificationItem } from '../types/notification';
import { ScreenStatus } from '../types/screenStatus';
import { formatHalifaxShortDate, formatHalifaxTime, halifaxDayOffset } from '../utils/halifaxTime';
import { useCoursesData } from './useCoursesData';
import { useNow } from './useNow';

export const loggedNotificationsKey = ['loggedNotifications'];

export type NotificationsData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  notifications: NotificationItem[];
  setRead: (id: string, isRead: boolean) => Promise<void>;
  markAllRead: () => Promise<void>;
};

const unknownCourse: CourseSummary = { id: '', name: 'A course', prefix: '', code: 'A course', hue: 0 };

function dayGroup(dayOffset: number): NotificationItem['group'] {
  if (dayOffset >= 0) return 'Today';
  if (dayOffset === -1) return 'Yesterday';
  return dayOffset > -7 ? 'This week' : 'Earlier';
}

// Feedback sits with grades on this list, because the list only has due, grade and news filters.
function toItem(entry: LoggedNotification, courses: CourseSummary[], now: number): NotificationItem {
  const dayOffset = halifaxDayOffset(entry.createdAt, now);
  return {
    id: `log-${entry.id}`,
    kind: entry.kind === 'announcement' ? 'news' : 'grade',
    title: entry.title,
    course: courses.find((course) => course.id === entry.courseId) ?? unknownCourse,
    group: dayGroup(dayOffset),
    timeLabel: dayOffset >= 0 ? formatHalifaxTime(entry.createdAt) : formatHalifaxShortDate(entry.createdAt),
    isUnread: !entry.isRead,
    // A grade's value is never saved, so there is nothing to reveal.
    scoreText: '',
    dueTime: '',
  };
}

// REAL data (phase 6): the notifications the background check posted, kept in the local database.
export function useNotificationsData(): NotificationsData {
  const queryClient = useQueryClient();
  const now = useNow();
  const { courses } = useCoursesData();
  const query = useQuery({ queryKey: loggedNotificationsKey, queryFn: readLoggedNotifications, staleTime: 0 });

  const notifications = useMemo(
    () =>
      (query.data ?? [])
        .filter((entry) => entry.kind === 'announcement' || entry.kind === 'grade' || entry.kind === 'feedback')
        .map((entry) => toItem(entry, courses, now)),
    [query.data, courses, now],
  );

  async function setRead(id: string, isRead: boolean) {
    await setLoggedRead(Number(id.replace('log-', '')), isRead);
    await queryClient.invalidateQueries({ queryKey: loggedNotificationsKey });
  }
  async function markAllRead() {
    await markAllLoggedRead();
    await queryClient.invalidateQueries({ queryKey: loggedNotificationsKey });
  }

  const status: ScreenStatus = query.isError ? 'error' : query.isPending ? 'loading' : 'ready';
  return { status, minutesSinceUpdate: 0, notifications, setRead, markAllRead };
}
