// Where a tap on a notification should go, from the data the notification carries. Pure so it can be tested.
export type NotificationTarget =
  { screen: 'Course'; courseId: string } | { screen: 'Reminders' } | { screen: 'Notifications' } | null;

export function notificationTargetFor(data: Record<string, unknown> | undefined): NotificationTarget {
  if (!data) return { screen: 'Notifications' };
  if (data.kind === 'signin') return null;
  if (data.kind === 'reminder') return { screen: 'Reminders' };
  if (typeof data.courseId === 'string' && data.courseId) return { screen: 'Course', courseId: data.courseId };
  // Item ids look like assignment:{courseId}:{itemId}, so the course is the middle part.
  if (typeof data.itemId === 'string') {
    const [, courseId] = data.itemId.split(':');
    if (courseId) return { screen: 'Course', courseId };
  }
  return { screen: 'Notifications' };
}
