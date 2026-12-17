import { DueItem } from '../types/dueItem';

export type DueSoonRow = { id: string; title: string; courseCode: string; whenLabel: string; isOverdue: boolean };
export type WidgetNotification = { title: string; courseCode: string; kindLabel: string };
export type DueSoonSnapshot = {
  // More rows than the widget draws, so ticking one off from the widget brings the next one up without opening the app.
  rows: DueSoonRow[];
  // Open items beyond `rows`.
  moreCount: number;
  unreadCount: number;
  latestUnread: WidgetNotification[];
  updatedAt: number;
};

export const dueSoonRowsDrawn = 4;
export const dueSoonRowsStored = 8;
export const notificationsDrawn = 3;

// The notification fields the widget needs, so the widget code does not depend on the notifications screen's types.
export type NotificationForWidget = { title: string; courseCode: string; kind: string; isUnread: boolean };

// What the "Due soon" widget draws: work that is not done and not handed in, overdue first, then by due time; and a count and the
// latest titles of unread notifications. Only titles, course codes and due times, never a grade (decision 0030). The widget cannot ask
// for data itself, so the app writes this after each check. `notifications` must be newest first.
export function buildDueSoonSnapshot(
  items: DueItem[],
  doneIds: Set<string>,
  notifications: NotificationForWidget[],
  now: number,
): DueSoonSnapshot {
  const open = items
    .filter((item) => item.group !== 'Past' && item.type !== 'reminder' && !doneIds.has(item.id) && !item.submittedDate)
    .sort((a, b) => a.dueAt - b.dueAt);
  const unread = notifications.filter((notification) => notification.isUnread);
  return {
    rows: open.slice(0, dueSoonRowsStored).map((item) => ({
      id: item.id,
      title: item.title,
      courseCode: item.course.code,
      whenLabel: item.isOverdue ? `Overdue · ${item.dueLabel}` : item.dueLabel,
      isOverdue: item.isOverdue,
    })),
    moreCount: Math.max(0, open.length - dueSoonRowsStored),
    unreadCount: unread.length,
    latestUnread: unread.slice(0, notificationsDrawn).map((notification) => ({
      title: notification.title,
      courseCode: notification.courseCode,
      kindLabel: notification.kind === 'news' ? 'News' : 'Grade',
    })),
    updatedAt: now,
  };
}

// The snapshot after one row is ticked off from the widget, before the app has a chance to rebuild it.
export function withoutRow(snapshot: DueSoonSnapshot, rowId: string): DueSoonSnapshot {
  return { ...snapshot, rows: snapshot.rows.filter((row) => row.id !== rowId) };
}
